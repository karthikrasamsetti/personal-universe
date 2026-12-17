import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { techArticles } from "@/db/schema";
import { fetchGoogleNewsRss, fetchRssFeed } from "@/lib/rss";

type NormalizedTechItem = {
  title: string;
  url: string;
  source: string;
  topic: "qa" | "ai" | "software" | "nextjs" | "agents";
  summary: string;
  score: number;
  tags: string[];
  publishedAt: Date;
};

function classifyTopic(text: string): "qa" | "ai" | "software" | "nextjs" | "agents" {
  if (/(playwright|selenium|cypress|jmeter|k6|gatling|load test|qa automation|sdet|test automation|ai in qa|ai testing|quality engineering)/i.test(text)) {
    return "qa";
  }
  if (/\b(agent|mcp|rag|pgvector|tool calling|workflow)\b/i.test(text)) {
    return "agents";
  }
  if (/\b(next\.?js|react|vercel|typescript|tailwind)\b/i.test(text)) {
    return "nextjs";
  }
  if (/\b(ai|llm|gpt|gemini|claude|openai|anthropic|model|embedding)\b/i.test(text)) {
    return "ai";
  }
  return "software";
}

async function fetchHackerNewsTop(): Promise<NormalizedTechItem[]> {
  try {
    const idsRes = await fetch(
      "https://hacker-news.firebaseio.com/v0/topstories.json",
      { next: { revalidate: 900 } }
    );
    if (!idsRes.ok) return [];
    const ids: number[] = (await idsRes.json()).slice(0, 35);

    const items = await Promise.all(
      ids.map(async (id) => {
        try {
          const r = await fetch(
            `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
            { next: { revalidate: 900 } }
          );
          if (!r.ok) return null;
          return r.json();
        } catch {
          return null;
        }
      })
    );

    const relevant = items.filter((it) => {
      if (!it || !it.title || !it.url) return false;
      return /(ai|llm|agent|rag|gpt|gemini|claude|react|next|typescript|postgres|vector|software|dev|code|open.?source|api|rust|python|system)/i.test(
        it.title
      );
    });

    return relevant.slice(0, 14).map((it) => ({
      title: String(it.title),
      url: String(it.url),
      source: "Hacker News",
      topic: classifyTopic(String(it.title)),
      summary: `${it.score ?? 0} points · ${it.descendants ?? 0} comments on Hacker News`,
      score: Number(it.score ?? 0),
      tags: ["Hacker News", classifyTopic(String(it.title)).toUpperCase()],
      publishedAt: it.time ? new Date(Number(it.time) * 1000) : new Date(),
    }));
  } catch {
    return [];
  }
}

async function fetchDevToArticles(): Promise<NormalizedTechItem[]> {
  try {
    const [aiRes, webRes, qaRes] = await Promise.all([
      fetch("https://dev.to/api/articles?tag=ai&top=7&per_page=8", {
        next: { revalidate: 1800 },
      }),
      fetch("https://dev.to/api/articles?tag=nextjs&top=7&per_page=6", {
        next: { revalidate: 1800 },
      }),
      fetch("https://dev.to/api/articles?tag=testing&top=7&per_page=8", {
        next: { revalidate: 1800 },
      }),
    ]);
    const aiList = aiRes.ok ? await aiRes.json() : [];
    const webList = webRes.ok ? await webRes.json() : [];
    const qaList = qaRes.ok ? await qaRes.json() : [];
    const combined = [
      ...(Array.isArray(qaList) ? qaList : []),
      ...(Array.isArray(aiList) ? aiList : []),
      ...(Array.isArray(webList) ? webList : []),
    ];

    return combined.slice(0, 18).map((a: Record<string, unknown>) => ({
      title: String(a.title ?? "Tech Article"),
      url: String(a.url ?? ""),
      source: "Dev.to",
      topic: classifyTopic(`${a.title ?? ""} ${a.description ?? ""}`),
      summary: String(a.description ?? "").slice(0, 240),
      score: Number(a.public_reactions_count ?? 0),
      tags: Array.isArray(a.tag_list)
        ? a.tag_list.slice(0, 4).map((t) => String(t))
        : ["Dev"],
      publishedAt: a.published_at ? new Date(String(a.published_at)) : new Date(),
    }));
  } catch {
    return [];
  }
}

async function fetchAiTechRss(): Promise<NormalizedTechItem[]> {
  const [aiItems, qaItems] = await Promise.all([
    fetchGoogleNewsRss(
      "AI agents LLM Gemini OpenAI Anthropic Next.js software engineering",
      8
    ),
    fetchGoogleNewsRss(
      "AI in QA Playwright test automation k6 JMeter performance testing",
      6
    ),
  ]);
  return [
    ...qaItems.map((it) => ({
      title: it.title,
      url: it.url,
      source: it.source,
      topic: "qa" as const,
      summary: it.summary,
      score: 65,
      tags: ["QA & Perf", "AI in QA"],
      publishedAt: it.publishedAt,
    })),
    ...aiItems.map((it) => ({
      title: it.title,
      url: it.url,
      source: it.source,
      topic: classifyTopic(it.title),
      summary: it.summary,
      score: 50,
      tags: ["AI News", classifyTopic(it.title)],
      publishedAt: it.publishedAt,
    })),
  ];
}

async function fetchTrustedTechBlogs(): Promise<NormalizedTechItem[]> {
  const [tcItems, vercelItems, mitAi] = await Promise.all([
    fetchRssFeed("https://techcrunch.com/category/artificial-intelligence/feed/", "TechCrunch AI", 6),
    fetchRssFeed("https://vercel.com/atom", "Vercel Blog", 6),
    fetchRssFeed("https://www.technologyreview.com/topic/artificial-intelligence/feed", "MIT Tech Review", 5),
  ]);

  return [...tcItems, ...vercelItems, ...mitAi].map((it) => ({
    title: it.title,
    url: it.url,
    source: it.source,
    topic: classifyTopic(`${it.title} ${it.summary}`),
    summary: it.summary,
    score: 80,
    tags: [it.source, classifyTopic(it.title)],
    publishedAt: it.publishedAt,
  }));
}

export async function refreshTechNews() {
  const db = getDb();
  const [hn, devto, rss, trusted] = await Promise.all([
    fetchHackerNewsTop(),
    fetchDevToArticles(),
    fetchAiTechRss(),
    fetchTrustedTechBlogs(),
  ]);

  const combined = [...hn, ...devto, ...rss, ...trusted].filter((x) =>
    Boolean(x.url)
  );
  let insertedCount = 0;

  for (const item of combined) {
    const res = await db
      .insert(techArticles)
      .values({
        id: `tech-${crypto.randomUUID()}`,
        title: item.title,
        url: item.url,
        source: item.source,
        topic: item.topic,
        summary: item.summary,
        score: item.score,
        tags: item.tags,
        isBookmarked: false,
        publishedAt: Number.isNaN(item.publishedAt.getTime())
          ? new Date()
          : item.publishedAt,
        fetchedAt: new Date(),
      })
      .onConflictDoNothing({ target: techArticles.url })
      .returning({ id: techArticles.id });
    insertedCount += res.length;
  }

  const latest = await db
    .select()
    .from(techArticles)
    .orderBy(desc(techArticles.publishedAt))
    .limit(60);

  return { insertedCount, articles: latest };
}
