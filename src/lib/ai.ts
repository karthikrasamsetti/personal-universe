import { embed, generateText, Output } from "ai";
import { sql, desc } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { knowledgeVectors } from "@/db/schema";

export const DEFAULT_CHAT_MODEL = "google/gemini-4-hydrogen";
export const FAST_MODEL = "google/gemini-4-neon-fast";
export const EMBEDDING_MODEL = "openai/text-embedding-3-small";

export const AVAILABLE_MODELS = [
  {
    id: "google/gemini-4-hydrogen",
    label: "Gemini 4 Hydrogen",
    tier: "Reasoning & Agents",
  },
  {
    id: "google/gemini-4-neon-fast",
    label: "Gemini 4 Neon Fast",
    tier: "Fast & Light",
  },
  {
    id: "anthropic/claude-sonnet-5.5",
    label: "Claude Sonnet 5.5",
    tier: "Editorial & Code",
  },
  {
    id: "openai/gpt-6.3-astra",
    label: "GPT-6.3 Astra",
    tier: "Deep Synthesis",
  },
] as const;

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

  // Keyword fallback when vector index isn't populated yet or AI Gateway key isn't active
  const pattern = `%${query.trim().split(/\s+/).slice(0, 3).join("%")}%`;
  const keywordRows = await db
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
      sql`${knowledgeVectors.title} ILIKE ${pattern} OR ${knowledgeVectors.content} ILIKE ${pattern}`
    )
    .limit(limit);

  return {
    matches: keywordRows.map((r) => ({ ...r, similarity: 0.72 })),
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
    model,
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
