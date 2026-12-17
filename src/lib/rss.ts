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

export async function fetchGoogleNewsRss(
  query: string,
  limit = 6
): Promise<ParsedRssItem[]> {
  if (!query.trim()) return [];
  const encoded = encodeURIComponent(query.trim());
  const rssUrl = `https://news.google.com/rss/search?q=${encoded}&hl=en-IN&gl=IN&ceid=IN:en`;

  try {
    const res = await fetch(rssUrl, {
      headers: {
        "User-Agent": "PersonalUniverseApp/1.0 (+https://vercel.com)",
      },
      next: { revalidate: 900 },
    });
    if (!res.ok) return [];

    const xml = await res.text();
    const parsed = parser.parse(xml);
    const rawItems = parsed?.rss?.channel?.item;
    if (!rawItems) return [];

    const list = Array.isArray(rawItems) ? rawItems : [rawItems];
    return list.slice(0, limit).map((item: Record<string, unknown>) => {
      const rawTitle = String(item.title ?? "Untitled update");
      const sourceObj = item.source as Record<string, unknown> | string | undefined;
      const sourceName =
        typeof sourceObj === "object" && sourceObj !== null
          ? String(sourceObj["#text"] ?? "News")
          : typeof sourceObj === "string"
            ? sourceObj
            : rawTitle.includes(" - ")
              ? rawTitle.split(" - ").pop() ?? "News"
              : "News";

      const cleanTitle = rawTitle.includes(" - ")
        ? rawTitle.slice(0, rawTitle.lastIndexOf(" - ")).trim()
        : rawTitle;

      const pubDate = item.pubDate ? new Date(String(item.pubDate)) : new Date();

      return {
        title: cleanTitle,
        url: String(item.link ?? ""),
        source: sourceName,
        publishedAt: Number.isNaN(pubDate.getTime()) ? new Date() : pubDate,
        summary: stripHtml(String(item.description ?? "")).slice(0, 280),
      };
    }).filter((x) => Boolean(x.url));
  } catch (err) {
    console.warn(`[RSS] Failed fetching query "${query}":`, err);
    return [];
  }
}

export async function refreshNewsForAllVaults(locationQuery = "Kakinada Andhra Pradesh") {
  const db = getDb();
  const vaults = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.isArchived, false));

  let insertedCount = 0;

  // Fetch for each active vault with a newsQuery
  const tasks = vaults
    .filter((v) => v.newsQuery.trim().length > 0)
    .map(async (vault) => {
      const query =
        vault.category === "local" && locationQuery
          ? locationQuery
          : vault.newsQuery;
      const items = await fetchGoogleNewsRss(query, 5);
      for (const item of items) {
        const id = crypto.randomUUID();
        const res = await db
          .insert(newsItems)
          .values({
            id,
            vaultId: vault.id,
            category: vault.category,
            title: item.title,
            source: item.source,
            url: item.url,
            imageUrl: vault.imageUrl,
            summary: item.summary,
            publishedAt: item.publishedAt,
            fetchedAt: new Date(),
          })
          .onConflictDoNothing({ target: newsItems.url })
          .returning({ id: newsItems.id });
        insertedCount += res.length;
      }
    });

  await Promise.allSettled(tasks);

  const latest = await db
    .select()
    .from(newsItems)
    .orderBy(desc(newsItems.publishedAt))
    .limit(40);

  return { insertedCount, latestCount: latest.length };
}
