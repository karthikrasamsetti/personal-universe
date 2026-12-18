import { XMLParser } from "fast-xml-parser";
import { and, desc, eq, like } from "drizzle-orm";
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
  imageUrl: string;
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
    url: "https://www.bing.com/news/search?q=India+cricket+OR+Mumbai+Indians+IPL+match&format=rss&mkt=en-IN",
  },
  {
    source: "PKL & Kabaddi Radar",
    category: "kabaddi",
    url: "https://www.bing.com/news/search?q=Pro+Kabaddi+League+OR+Telugu+Titans+OR+India+kabaddi&format=rss&mkt=en-IN",
  },
  {
    source: "Barca Matchday",
    category: "football",
    url: "https://www.bing.com/news/search?q=FC+Barcelona+OR+Lionel+Messi+match&format=rss&mkt=en-IN",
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

function normalizeNewsUrl(rawLink: string): string {
  const link = rawLink.trim();
  if (!link) return "";
  try {
    if (link.includes("bing.com/news/apiclick.aspx")) {
      const target = new URL(link).searchParams.get("url");
      if (target && /^https?:\/\//i.test(target)) {
        return target;
      }
    }
  } catch {
    // keep raw link
  }
  return link;
}

function upgradeImageUrl(rawUrl: string): string {
  let url = rawUrl.trim();
  if (!url || !/^https?:\/\//i.test(url)) return "";
  if (/1x1|pixel|spacer|doubleclick|googlesyndication|rsslogo\.gif/i.test(url)) {
    return "";
  }
  if (url.startsWith("http://www.bing.com/th") || url.startsWith("https://www.bing.com/th")) {
    url = url.replace(/^http:\/\//i, "https://");
    if (!/[?&]w=/.test(url)) {
      url += (url.includes("?") ? "&" : "?") + "w=800&h=450&c=14";
    }
  }
  return url;
}

function extractRssImage(
  item: Record<string, unknown>,
  rawHtmlDesc: string
): string {
  const candidates: Array<unknown> = [];

  // Bing News <News:Image>
  const newsImg = item["News:Image"];
  if (typeof newsImg === "string") candidates.push(newsImg);

  // <media:group> -> media:content
  const mediaGroup = item["media:group"] as Record<string, unknown> | undefined;
  const groupContent = mediaGroup?.["media:content"];
  if (Array.isArray(groupContent)) {
    for (const m of groupContent) {
      candidates.push((m as Record<string, unknown>)?.["@_url"]);
    }
  } else if (groupContent && typeof groupContent === "object") {
    candidates.push((groupContent as Record<string, unknown>)["@_url"]);
  }

  const mediaContent = item["media:content"];
  if (Array.isArray(mediaContent)) {
    for (const m of mediaContent) {
      candidates.push((m as Record<string, unknown>)?.["@_url"]);
    }
  } else if (mediaContent && typeof mediaContent === "object") {
    candidates.push((mediaContent as Record<string, unknown>)["@_url"]);
  }

  const mediaThumb = item["media:thumbnail"];
  if (Array.isArray(mediaThumb)) {
    for (const m of mediaThumb) {
      candidates.push((m as Record<string, unknown>)?.["@_url"]);
    }
  } else if (mediaThumb && typeof mediaThumb === "object") {
    candidates.push((mediaThumb as Record<string, unknown>)["@_url"]);
  }

  const enclosure = item.enclosure;
  if (enclosure && typeof enclosure === "object") {
    const enc = enclosure as Record<string, unknown>;
    const type = String(enc["@_type"] ?? "");
    const url = String(enc["@_url"] ?? "");
    if (type.startsWith("image/") || /\.(jpe?g|png|webp|avif)/i.test(url)) {
      candidates.push(url);
    }
  }

  const encodedHtml =
    typeof item["content:encoded"] === "string" ? item["content:encoded"] : "";
  for (const htmlBlock of [rawHtmlDesc, encodedHtml]) {
    const imgMatch = /<img[^>]+src=["']([^"']+)["']/i.exec(htmlBlock);
    if (imgMatch?.[1]) candidates.push(imgMatch[1]);
  }

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const upgraded = upgradeImageUrl(raw);
    if (upgraded) return upgraded;
  }
  return "";
}

async function fetchOgImageSafe(articleUrl: string): Promise<string> {
  if (!articleUrl || articleUrl.includes("news.google.com/rss/articles")) {
    return "";
  }
  try {
    const res = await fetch(articleUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; PersonalUniverse/1.0; +https://vercel.com)",
      },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return "";
    const html = (await res.text()).slice(0, 64000);
    const metaPatterns = [
      /<meta[^>]+(?:property|name)=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']og:image(?::secure_url)?["']/i,
      /<meta[^>]+(?:property|name)=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']twitter:image(?::src)?["']/i,
    ];
    for (const pattern of metaPatterns) {
      const m = pattern.exec(html);
      const rawImg = m?.[1]?.trim();
      if (!rawImg) continue;
      let resolved = rawImg;
      if (rawImg.startsWith("/")) {
        resolved = new URL(rawImg, articleUrl).toString();
      }
      if (
        /^https?:\/\//i.test(resolved) &&
        !/1x1|pixel|spacer|doubleclick|googlesyndication|favicon|sprite/i.test(
          resolved
        )
      ) {
        return resolved;
      }
    }
    return "";
  } catch {
    return "";
  }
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
        const bingSource =
          typeof item["News:Source"] === "string" ? item["News:Source"] : "";
        const sourceName =
          bingSource ||
          (typeof sourceObj === "object" && sourceObj !== null
            ? String(sourceObj["#text"] ?? fallbackSource)
            : typeof sourceObj === "string"
              ? sourceObj
              : rawTitle.includes(" - ") && fallbackSource === "Google News"
                ? rawTitle.split(" - ").pop() ?? fallbackSource
                : fallbackSource);

        const cleanTitle =
          fallbackSource === "Google News" && rawTitle.includes(" - ")
            ? rawTitle.slice(0, rawTitle.lastIndexOf(" - ")).trim()
            : rawTitle.trim();

        const linkRaw = item.link;
        const rawLinkStr =
          typeof linkRaw === "object" && linkRaw !== null
            ? String((linkRaw as Record<string, unknown>)["@_href"] ?? "")
            : String(linkRaw ?? "");
        const link = normalizeNewsUrl(rawLinkStr);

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
          imageUrl: extractRssImage(item, descText),
        };
      })
      .filter((x) => Boolean(x.url));
  } catch {
    return [];
  }
}

export async function fetchTopicNewsRss(
  query: string,
  limit = 6
): Promise<ParsedRssItem[]> {
  if (!query.trim()) return [];
  const encoded = encodeURIComponent(query.trim());
  const bingUrl = `https://www.bing.com/news/search?q=${encoded}&format=rss&mkt=en-IN`;
  const bingItems = await fetchRssFeed(bingUrl, "Bing News", limit);
  if (bingItems.length > 0) return bingItems;

  const googleUrl = `https://news.google.com/rss/search?q=${encoded}&hl=en-IN&gl=IN&ceid=IN:en`;
  return fetchRssFeed(googleUrl, "Google News", limit);
}

export const fetchGoogleNewsRss = fetchTopicNewsRss;

async function saveNewsWithImageUpgrade(
  db: ReturnType<typeof getDb>,
  params: {
    vaultId: string | null;
    category: string;
    item: ParsedRssItem;
    resolvedImg: string;
    hasRealPhoto: boolean;
  }
) {
  const { vaultId, category, item, resolvedImg, hasRealPhoto } = params;
  if (hasRealPhoto) {
    const res = await db
      .insert(newsItems)
      .values({
        id: crypto.randomUUID(),
        vaultId,
        category,
        title: item.title,
        source: item.source,
        url: item.url,
        imageUrl: resolvedImg,
        summary: item.summary,
        publishedAt: item.publishedAt,
        fetchedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: newsItems.url,
        set: {
          imageUrl: resolvedImg,
          fetchedAt: new Date(),
        },
      })
      .returning({ id: newsItems.id });
    return res.length;
  }

  const res = await db
    .insert(newsItems)
    .values({
      id: crypto.randomUUID(),
      vaultId,
      category,
      title: item.title,
      source: item.source,
      url: item.url,
      imageUrl: resolvedImg,
      summary: item.summary,
      publishedAt: item.publishedAt,
      fetchedAt: new Date(),
    })
    .onConflictDoNothing({ target: newsItems.url })
    .returning({ id: newsItems.id });
  return res.length;
}

export async function refreshNewsForAllVaults(
  locationQuery = "Kakinada Andhra Pradesh"
) {
  const db = getDb();

  // Remove old Google News wrapper rows that only stored local duplicate covers
  await db
    .delete(newsItems)
    .where(
      and(
        like(newsItems.url, "%news.google.com%"),
        like(newsItems.imageUrl, "/images/%")
      )
    );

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

  // 1. Fetch Bing News RSS (with real <News:Image> & publisher URLs) per active vault
  const vaultTasks = vaults
    .filter((v) => v.newsQuery.trim().length > 0)
    .map(async (vault) => {
      const query =
        vault.category === "local" && locationQuery
          ? locationQuery
          : vault.newsQuery;
      const items = await fetchTopicNewsRss(query, 4);
      const galleryPool = (vault.metadata?.gallery ?? [])
        .map((g) => g.url)
        .filter(Boolean);
      const fallbackPool = Array.from(
        new Set([...galleryPool, vault.coverUrl, vault.imageUrl].filter(Boolean))
      );

      const ogFallbacks = await Promise.all(
        items.map((it, i) =>
          !it.imageUrl && i < 4 ? fetchOgImageSafe(it.url) : Promise.resolve("")
        )
      );

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const livePhoto = item.imageUrl || ogFallbacks[i] || "";
        const fallbackImg =
          fallbackPool[(i + vault.sortOrder) % Math.max(1, fallbackPool.length)] ??
          "";
        const resolvedImg = livePhoto || fallbackImg;

        insertedCount += await saveNewsWithImageUpgrade(db, {
          vaultId: vault.id,
          category: vault.category,
          item,
          resolvedImg,
          hasRealPhoto: Boolean(livePhoto),
        });
      }
    });

  // 2. Fetch direct trusted editorial RSS feeds (ESPNcricinfo, BBC Sport, ESPN FC, The Hindu, Bing Matchdays)
  const trustedTasks = TRUSTED_RSS_FEEDS.map(async (feed) => {
    const items = await fetchRssFeed(feed.url, feed.source, 8);
    const filtered = feed.keywordFilter
      ? items.filter((it) =>
          feed.keywordFilter!.test(`${it.title} ${it.summary}`)
        )
      : items.slice(0, 5);

    const matchedVault = categoryVaultMap.get(feed.category);
    const galleryPool = (matchedVault?.metadata?.gallery ?? [])
      .map((g) => g.url)
      .filter(Boolean);
    const fallbackPool = Array.from(
      new Set(
        [
          ...galleryPool,
          matchedVault?.coverUrl,
          matchedVault?.imageUrl,
        ].filter(Boolean) as string[]
      )
    );

    const ogImages = await Promise.all(
      filtered.map((item, i) =>
        !item.imageUrl && i < 5 ? fetchOgImageSafe(item.url) : Promise.resolve("")
      )
    );

    for (let i = 0; i < filtered.length; i++) {
      const item = filtered[i];
      const livePhoto = item.imageUrl || ogImages[i] || "";
      const fallbackImg =
        fallbackPool[i % Math.max(1, fallbackPool.length)] ?? "";
      const resolvedImg = livePhoto || fallbackImg;

      insertedCount += await saveNewsWithImageUpgrade(db, {
        vaultId: matchedVault?.id ?? null,
        category: feed.category,
        item,
        resolvedImg,
        hasRealPhoto: Boolean(livePhoto),
      });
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
