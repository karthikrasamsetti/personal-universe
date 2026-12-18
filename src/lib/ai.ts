import { embed, generateText, Output, type LanguageModel } from "ai";
import { google } from "@ai-sdk/google";
import { sql, desc, ilike, or, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  interestVaults,
  journeyEntries,
  knowledgeVectors,
  newsItems,
  notesPosts,
  timelineEvents,
  userPreferences,
} from "@/db/schema";
import {
  AVAILABLE_MODELS,
  DEFAULT_CHAT_MODEL,
  FAST_MODEL,
} from "@/lib/ai-constants";

export { AVAILABLE_MODELS, DEFAULT_CHAT_MODEL, FAST_MODEL };
export const EMBEDDING_MODEL = "openai/text-embedding-3-small";

const FREE_GOOGLE_MODEL_MAP: Record<string, string> = {
  "google/gemini-3.5-flash": "gemini-3.5-flash",
  "google/gemini-3.5-flash-lite": "gemini-3.5-flash-lite",
  "google/gemini-4-neon-fast": "gemini-3.5-flash-lite",
  "google/gemini-4-hydrogen": "gemini-3.5-flash",
};

export function isUsingFreeGoogleKey(): boolean {
  return (
    Boolean(process.env.GOOGLE_GENERATIVE_AI_API_KEY?.trim()) &&
    process.env.AI_PREFER_GATEWAY !== "true"
  );
}

export function resolveLanguageModel(
  modelId: string = DEFAULT_CHAT_MODEL
): LanguageModel {
  if (isUsingFreeGoogleKey()) {
    const mapped = FREE_GOOGLE_MODEL_MAP[modelId] ?? "gemini-3.5-flash";
    return google(mapped);
  }
  return modelId;
}

export async function consumeAiQuota(): Promise<{
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  enabled: boolean;
  reason?: string;
}> {
  const db = getDb();
  const todayKey = new Date().toISOString().slice(0, 10);

  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const enabled = prefs?.aiEnabled ?? true;
  const limit = prefs?.aiDailyLimit ?? 40;
  const currentUsed =
    prefs && prefs.aiQuotaDate === todayKey ? prefs.aiRequestsToday : 0;

  if (!enabled) {
    return {
      allowed: false,
      used: currentUsed,
      limit,
      remaining: 0,
      enabled: false,
      reason:
        "Live AI is currently paused in Settings. Using instant local SQL/RSS fallback.",
    };
  }

  if (currentUsed >= limit) {
    return {
      allowed: false,
      used: currentUsed,
      limit,
      remaining: 0,
      enabled: true,
      reason: `Daily free-tier AI budget (${limit} calls) reached. Switched to local SQL/RSS fallback—adjust limit anytime in Settings.`,
    };
  }

  const nextUsed = currentUsed + 1;
  await db
    .insert(userPreferences)
    .values({
      id: "owner",
      aiEnabled: enabled,
      aiDailyLimit: limit,
      aiRequestsToday: nextUsed,
      aiQuotaDate: todayKey,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userPreferences.id,
      set: {
        aiRequestsToday: nextUsed,
        aiQuotaDate: todayKey,
        updatedAt: new Date(),
      },
    });

  return {
    allowed: true,
    used: nextUsed,
    limit,
    remaining: Math.max(0, limit - nextUsed),
    enabled: true,
  };
}

export function getAiSetupHint(error: unknown): string | null {
  const message =
    error instanceof Error ? error.message : String(error ?? "");
  if (
    message.includes("customer_verification_required") ||
    message.includes("add-credit-card") ||
    message.includes("403")
  ) {
    return "Vercel AI Gateway requires card verification to unlock free gateway credits. Add a card at https://vercel.com/karthikrasamsetti-7391s-projects/~/ai-gateway?modal=add-credit-card or set AI_GATEWAY_API_KEY in .env.local.";
  }
  if (message.includes("OIDC") || message.includes("401")) {
    return "AI Gateway token expired or missing. Refresh with `npx vercel env pull .env.local --yes` or set AI_GATEWAY_API_KEY.";
  }
  return null;
}

export async function generateEmbeddingSafe(
  text: string
): Promise<number[] | null> {
  const clean = text.trim().slice(0, 8000);
  if (!clean) return null;
  try {
    if (isUsingFreeGoogleKey()) {
      const { embedding } = await embed({
        model: google.embedding("gemini-embedding-001"),
        value: clean,
        providerOptions: {
          google: {
            outputDimensionality: 1536,
          },
        },
      });
      return embedding;
    }

    const { embedding } = await embed({
      model: EMBEDDING_MODEL,
      value: clean,
    });
    return embedding;
  } catch (err) {
    console.warn("[RAG] Embedding skipped:", getAiSetupHint(err) ?? err);
    return null;
  }
}

export async function upsertKnowledgeVector(params: {
  sourceType: "vault" | "timeline" | "journey" | "post" | "news";
  sourceId: string;
  title: string;
  content: string;
  metadata?: Record<string, unknown>;
}) {
  const embedding = await generateEmbeddingSafe(
    `${params.title}\n\n${params.content}`
  );
  if (!embedding) return false;

  const id = `${params.sourceType}:${params.sourceId}`;
  const db = getDb();

  await db
    .insert(knowledgeVectors)
    .values({
      id,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      title: params.title,
      content: params.content,
      metadata: params.metadata ?? {},
      embedding,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: knowledgeVectors.id,
      set: {
        title: params.title,
        content: params.content,
        metadata: params.metadata ?? {},
        embedding,
        updatedAt: new Date(),
      },
    });

  return true;
}

export type RagMatch = {
  id: string;
  sourceType: string;
  sourceId: string;
  title: string;
  content: string;
  similarity: number;
  metadata: Record<string, unknown>;
};

export async function searchKnowledgeBase(
  query: string,
  limit = 6
): Promise<{ matches: RagMatch[]; mode: "hybrid-pgvector" | "keyword-fallback" }> {
  const db = getDb();
  const queryEmbedding = await generateEmbeddingSafe(query);

  if (queryEmbedding) {
    const vectorLiteral = `[${queryEmbedding.join(",")}]`;
    const rows = await db
      .select({
        id: knowledgeVectors.id,
        sourceType: knowledgeVectors.sourceType,
        sourceId: knowledgeVectors.sourceId,
        title: knowledgeVectors.title,
        content: knowledgeVectors.content,
        metadata: knowledgeVectors.metadata,
        similarity: sql<number>`1 - (${knowledgeVectors.embedding} <=> ${vectorLiteral}::vector)`,
      })
      .from(knowledgeVectors)
      .orderBy(
        desc(
          sql`1 - (${knowledgeVectors.embedding} <=> ${vectorLiteral}::vector)`
        )
      )
      .limit(limit);

    if (rows.length > 0) {
      return { matches: rows, mode: "hybrid-pgvector" };
    }
  }

  // Keyword fallback across live SQL tables + any existing vector rows
  const stopWords = new Set([
    "what",
    "have",
    "about",
    "from",
    "with",
    "that",
    "this",
    "your",
    "mine",
    "find",
    "search",
    "show",
    "tell",
    "latest",
    "news",
    "my",
    "for",
    "and",
    "the",
    "on",
    "in",
    "to",
    "of",
    "is",
  ]);
  const tokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w))
    .slice(0, 4);

  const primaryToken = tokens[0] ?? query.trim();
  const pattern = `%${primaryToken}%`;
  const altPattern = tokens[1] ? `%${tokens[1]}%` : pattern;

  const [keywordRows, vaults, timelines, journeys, posts, news] =
    await Promise.all([
      db
        .select({
          id: knowledgeVectors.id,
          sourceType: knowledgeVectors.sourceType,
          sourceId: knowledgeVectors.sourceId,
          title: knowledgeVectors.title,
          content: knowledgeVectors.content,
          metadata: knowledgeVectors.metadata,
        })
        .from(knowledgeVectors)
        .where(
          or(
            ilike(knowledgeVectors.title, pattern),
            ilike(knowledgeVectors.content, pattern)
          )
        )
        .limit(limit),
      db
        .select()
        .from(interestVaults)
        .where(
          or(
            ilike(interestVaults.name, pattern),
            ilike(interestVaults.category, pattern),
            ilike(interestVaults.tagline, pattern),
            ilike(interestVaults.summary, pattern),
            ilike(interestVaults.nivritiNotes, pattern),
            ilike(interestVaults.name, altPattern),
            ilike(interestVaults.summary, altPattern)
          )
        )
        .limit(limit),
      db
        .select({
          id: timelineEvents.id,
          vaultId: timelineEvents.vaultId,
          title: timelineEvents.title,
          eraOrYear: timelineEvents.eraOrYear,
          description: timelineEvents.description,
          milestoneType: timelineEvents.milestoneType,
          vaultName: interestVaults.name,
          vaultSlug: interestVaults.slug,
        })
        .from(timelineEvents)
        .leftJoin(
          interestVaults,
          eq(timelineEvents.vaultId, interestVaults.id)
        )
        .where(
          or(
            ilike(timelineEvents.title, pattern),
            ilike(timelineEvents.description, pattern),
            ilike(timelineEvents.eraOrYear, pattern),
            ilike(timelineEvents.title, altPattern)
          )
        )
        .limit(limit),
      db
        .select()
        .from(journeyEntries)
        .where(
          or(
            ilike(journeyEntries.title, pattern),
            ilike(journeyEntries.summary, pattern),
            ilike(journeyEntries.details, pattern),
            ilike(journeyEntries.title, altPattern)
          )
        )
        .orderBy(desc(journeyEntries.occurredAt))
        .limit(limit),
      db
        .select()
        .from(notesPosts)
        .where(
          or(
            ilike(notesPosts.title, pattern),
            ilike(notesPosts.content, pattern),
            ilike(notesPosts.title, altPattern),
            ilike(notesPosts.content, altPattern)
          )
        )
        .orderBy(desc(notesPosts.createdAt))
        .limit(limit),
      db
        .select()
        .from(newsItems)
        .where(
          or(
            ilike(newsItems.title, pattern),
            ilike(newsItems.summary, pattern),
            ilike(newsItems.category, pattern),
            ilike(newsItems.title, altPattern)
          )
        )
        .orderBy(desc(newsItems.publishedAt))
        .limit(limit),
    ]);

  const combined: RagMatch[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: RagMatch) => {
    if (seen.has(item.id)) return;
    seen.add(item.id);
    combined.push(item);
  };

  for (const r of keywordRows) {
    pushUnique({ ...r, similarity: 0.78 });
  }
  for (const v of vaults) {
    pushUnique({
      id: `vault:${v.id}`,
      sourceType: "vault",
      sourceId: v.id,
      title: `${v.name} (${v.category})`,
      content: `${v.tagline} — ${v.summary} | Nivriti: ${v.nivritiStatus}. ${v.nivritiNotes}`,
      similarity: 0.85,
      metadata: { slug: v.slug, category: v.category, nivritiStatus: v.nivritiStatus },
    });
  }
  for (const t of timelines) {
    pushUnique({
      id: `timeline:${t.id}`,
      sourceType: "timeline",
      sourceId: String(t.id),
      title: `${t.vaultName ?? "Vault"} · ${t.eraOrYear}: ${t.title}`,
      content: t.description || `${t.milestoneType} milestone in ${t.eraOrYear}`,
      similarity: 0.76,
      metadata: { slug: t.vaultSlug, eraOrYear: t.eraOrYear },
    });
  }
  for (const j of journeys) {
    pushUnique({
      id: `journey:${j.id}`,
      sourceType: "journey",
      sourceId: j.id,
      title: `${j.title} (${j.chapter})`,
      content: `${j.dateLabel}: ${j.summary} ${j.details}`,
      similarity: 0.8,
      metadata: { chapter: j.chapter, category: j.category },
    });
  }
  for (const p of posts) {
    pushUnique({
      id: `post:${p.id}`,
      sourceType: "post",
      sourceId: p.id,
      title: p.title || `${p.postType} post`,
      content: p.content,
      similarity: 0.79,
      metadata: { postType: p.postType },
    });
  }
  for (const n of news) {
    pushUnique({
      id: `news:${n.id}`,
      sourceType: "news",
      sourceId: n.id,
      title: n.title,
      content: `${n.source} · ${n.summary}`,
      similarity: 0.7,
      metadata: { url: n.url, source: n.source, category: n.category },
    });
  }

  return {
    matches: combined.slice(0, limit),
    mode: "keyword-fallback",
  };
}

export const GeneratedVaultSchema = z.object({
  name: z.string(),
  slug: z.string(),
  category: z.enum([
    "cricket",
    "kabaddi",
    "football",
    "tollywood",
    "politics",
    "tech",
    "local",
    "custom",
  ]),
  entityType: z.string(),
  tagline: z.string(),
  summary: z.string(),
  nivritiStatus: z.string(),
  nivritiNotes: z.string(),
  newsQuery: z.string(),
  keyStats: z.array(z.object({ label: z.string(), value: z.string() })),
  tags: z.array(z.string()),
  timeline: z.array(
    z.object({
      eraOrYear: z.string(),
      title: z.string(),
      description: z.string(),
      milestoneType: z.enum([
        "debut",
        "trophy",
        "movie",
        "era",
        "record",
        "nivriti",
        "milestone",
      ]),
    })
  ),
});

export async function generateStructuredVaultDraft(
  prompt: string,
  model = DEFAULT_CHAT_MODEL
) {
  const { output } = await generateText({
    model: resolveLanguageModel(model),
    output: Output.object({
      schema: GeneratedVaultSchema,
    }),
    prompt: `Create a rich, accurate, well-structured Interest Vault profile for: "${prompt}".
Include:
- concise tagline and informative summary
- chronological timeline events in order from earliest to latest (4-7 milestones)
- nivritiStatus and nivritiNotes (retirement, legacy, current era status, or ongoing mission)
- newsQuery optimized for Google News RSS search
- 3-4 keyStats (e.g., Matches, Titles, Debut, Role, or Key Metric)
- clean lowercase-hyphen slug.`,
  });

  return output;
}
