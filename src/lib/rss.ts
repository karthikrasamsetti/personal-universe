import { XMLParser } from "fast-xml-parser";
import { eq, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { interestVaults, newsItems } from "@/db/schema";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
});

export type ParsedRssItem = {
  title: string;
  url: string;
  source: string;
  publishedAt: Date;
  summary: string;
};

type TrustedFeed = {
  source: string;
  category: string;
  url: string;
  keywordFilter?: RegExp;
};

export const TRUSTED_RSS_FEEDS: TrustedFeed[] = [
  {
    source: "ESPNcricinfo",
    category: "cricket",
    url: "https://www.espncricinfo.com/rss/content/story/feeds/0.xml",
  },
  {
    source: "BBC Sport Cricket",
    category: "cricket",
    url: "https://feeds.bbci.co.uk/sport/cricket/rss.xml",
  },
  {
    source: "BBC Sport Football",
    category: "football",
    url: "https://feeds.bbci.co.uk/sport/football/rss.xml",
  },
  {
    source: "ESPN FC",
    category: "football",
    url: "https://www.espn.com/espn/rss/soccer/news",
  },
  {
    source: "The Hindu AP",
    category: "local",
    url: "https://www.thehindu.com/news/national/andhra-pradesh/feeder/default.rss",
  },
  {
    source: "The Hindu Telugu Cinema",
    category: "tollywood",
    url: "https://www.thehindu.com/entertainment/movies/feeder/default.rss",
    keywordFilter: /(telugu|tollywood|pawan|kalyan|hyderabad|andhra|prabhas|mahesh|ntr|ram charan|allu|rajamouli)/i,
  },
  {
    source: "The Hindu Politics",
    category: "politics",
    url: "https://www.thehindu.com/news/national/andhra-pradesh/feeder/default.rss",
    keywordFilter: /(janasena|pawan kalyan|andhra|assembly|deputy cm|kakinada|amaravati)/i,
  },
  {
    source: "Cricket Matchday",
    category: "cricket",
    url: "https://news.google.com/rss/search?q=India+cricket+OR+Mumbai+Indians+IPL+match+score+schedule&hl=en-IN&gl=IN&ceid=IN:en",
  },
  {
    source: "PKL & Kabaddi Radar",
    category: "kabaddi",
    url: "https://news.google.com/rss/search?q=Pro+Kabaddi+League+OR+India+kabaddi+match+schedule&hl=en-IN&gl=IN&ceid=IN:en",
  },
  {
    source: "Barca Matchday",
    category: "football",
    url: "https://news.google.com/rss/search?q=FC+Barcelona+OR+Lionel+Messi+match+result+fixture&hl=en-IN&gl=IN&ceid=IN:en",
  },
];

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export async function fetchRssFeed(
  feedUrl: string,
  fallbackSource: string,
  limit = 8
): Promise<ParsedRssItem[]> {
  try {
    const res = await fetch(feedUrl, {
      headers: {
        "User-Agent": "PersonalUniverseApp/1.0 (+https://vercel.com)",
      },
      next: { revalidate: 900 },
    });
    if (!res.ok) return [];

    const xml = await res.text();
    const parsed = parser.parse(xml);
    const rawItems =
      parsed?.rss?.channel?.item ?? parsed?.feed?.entry ?? null;
    if (!rawItems) return [];

    const list = Array.isArray(rawItems) ? rawItems : [rawItems];
    return list
      .slice(0, limit)
      .map((item: Record<string, unknown>) => {
        const rawTitle = String(
          typeof item.title === "object" && item.title !== null
            ? (item.title as Record<string, unknown>)["#text"] ?? "Untitled"
            : item.title ?? "Untitled"
        );
        const sourceObj = item.source as
          | Record<string, unknown>
          | string
          | undefined;
        const sourceName =
          typeof sourceObj === "object" && sourceObj !== null
            ? String(sourceObj["#text"] ?? fallbackSource)
            : typeof sourceObj === "string"
              ? sourceObj
              : rawTitle.includes(" - ") && fallbackSource === "Google News"
                ? rawTitle.split(" - ").pop() ?? fallbackSource
                : fallbackSource;

        const cleanTitle =
          fallbackSource === "Google News" && rawTitle.includes(" - ")
            ? rawTitle.slice(0, rawTitle.lastIndexOf(" - ")).trim()
            : rawTitle.trim();

        const linkRaw = item.link;
        const link =
          typeof linkRaw === "object" && linkRaw !== null
            ? String((linkRaw as Record<string, unknown>)["@_href"] ?? "")
            : String(linkRaw ?? "");

        const pubRaw = item.pubDate ?? item.updated ?? item.published;
        const pubDate = pubRaw ? new Date(String(pubRaw)) : new Date();

        const descRaw = item.description ?? item.summary ?? item.content ?? "";
        const descText =
          typeof descRaw === "object" && descRaw !== null
            ? String((descRaw as Record<string, unknown>)["#text"] ?? "")
            : String(descRaw);

        return {
          title: cleanTitle,
          url: link,
          source: sourceName,
          publishedAt: Number.isNaN(pubDate.getTime()) ? new Date() : pubDate,
          summary: stripHtml(descText).slice(0, 280),
        };
      })
      .filter((x) => Boolean(x.url));
  } catch {
    return [];
  }
}

export async function fetchGoogleNewsRss(
  query: string,
  limit = 6
): Promise<ParsedRssItem[]> {
  if (!query.trim()) return [];
  const encoded = encodeURIComponent(query.trim());
  const rssUrl = `https://news.google.com/rss/search?q=${encoded}&hl=en-IN&gl=IN&ceid=IN:en`;
  return fetchRssFeed(rssUrl, "Google News", limit);
}

export async function refreshNewsForAllVaults(
  locationQuery = "Kakinada Andhra Pradesh"
) {
  const db = getDb();
  const vaults = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.isArchived, false));

  let insertedCount = 0;
  const categoryVaultMap = new Map<string, (typeof vaults)[number]>();
  for (const v of vaults) {
    if (!categoryVaultMap.has(v.category)) {
      categoryVaultMap.set(v.category, v);
    }
  }

  // 1. Fetch Google News RSS tailored per active vault
  const vaultTasks = vaults
    .filter((v) => v.newsQuery.trim().length > 0)
    .map(async (vault) => {
      const query =
        vault.category === "local" && locationQuery
          ? locationQuery
          : vault.newsQuery;
      const items = await fetchGoogleNewsRss(query, 4);
      for (const item of items) {
        const res = await db
          .insert(newsItems)
          .values({
            id: crypto.randomUUID(),
            vaultId: vault.id,
            category: vault.category,
            title: item.title,
            source: item.source,
            url: item.url,
            imageUrl: vault.coverUrl || vault.imageUrl,
            summary: item.summary,
            publishedAt: item.publishedAt,
            fetchedAt: new Date(),
          })
          .onConflictDoNothing({ target: newsItems.url })
          .returning({ id: newsItems.id });
        insertedCount += res.length;
      }
    });

  // 2. Fetch direct trusted editorial RSS feeds (ESPNcricinfo, BBC Sport, ESPN FC, The Hindu)
  const trustedTasks = TRUSTED_RSS_FEEDS.map(async (feed) => {
    const items = await fetchRssFeed(feed.url, feed.source, 8);
    const filtered = feed.keywordFilter
      ? items.filter((it) =>
          feed.keywordFilter!.test(`${it.title} ${it.summary}`)
        )
      : items.slice(0, 5);

    const matchedVault = categoryVaultMap.get(feed.category);
    for (const item of filtered) {
      const res = await db
        .insert(newsItems)
        .values({
          id: crypto.randomUUID(),
          vaultId: matchedVault?.id ?? null,
          category: feed.category,
          title: item.title,
          source: item.source,
          url: item.url,
          imageUrl: matchedVault?.coverUrl || matchedVault?.imageUrl || "",
          summary: item.summary,
          publishedAt: item.publishedAt,
          fetchedAt: new Date(),
        })
        .onConflictDoNothing({ target: newsItems.url })
        .returning({ id: newsItems.id });
      insertedCount += res.length;
    }
  });

  await Promise.allSettled([...vaultTasks, ...trustedTasks]);

  const latest = await db
    .select()
    .from(newsItems)
    .orderBy(desc(newsItems.publishedAt))
    .limit(60);

  return {
    insertedCount,
    latestCount: latest.length,
    sourcesCount: vaults.length + TRUSTED_RSS_FEEDS.length,
  };
}
