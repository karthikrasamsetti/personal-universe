import { NextResponse } from "next/server";
import { generateText } from "ai";
import { z } from "zod";
import { getSessionOrNull } from "@/lib/session";
import {
  DEFAULT_CHAT_MODEL,
  consumeAiQuota,
  resolveLanguageModel,
  searchKnowledgeBase,
} from "@/lib/ai";

const EvalRequestSchema = z.object({
  prompt: z.string().min(1).max(4000),
  modelId: z.string().optional(),
  checkRag: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = EvalRequestSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid prompt" }, { status: 400 });
  }

  const quota = await consumeAiQuota();
  if (!quota.allowed) {
    return NextResponse.json(
      { error: quota.reason ?? "Daily AI limit reached", quota },
      { status: 429 }
    );
  }

  const modelId = parsed.data.modelId || DEFAULT_CHAT_MODEL;
  const start = Date.now();

  const rag = parsed.data.checkRag
    ? await searchKnowledgeBase(parsed.data.prompt, 3)
    : null;

  const contextBlock =
    rag && rag.matches.length > 0
      ? `\n\nRetrieved Second Brain Context (${rag.mode}):\n${rag.matches
          .map((m) => `- ${m.title}: ${m.content.slice(0, 220)}`)
          .join("\n")}`
      : "";

  try {
    const { text, usage } = await generateText({
      model: resolveLanguageModel(modelId),
      prompt: `${parsed.data.prompt}${contextBlock}`,
    });

    const latencyMs = Date.now() - start;

    return NextResponse.json({
      output: text,
      latencyMs,
      modelId,
      usage,
      ragMode: rag?.mode ?? null,
      ragMatches:
        rag?.matches.map((m) => ({
          title: m.title,
          sourceType: m.sourceType,
          similarity: Number(m.similarity.toFixed(3)),
        })) ?? [],
      quota,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Eval request failed",
        latencyMs: Date.now() - start,
        quota,
      },
      { status: 500 }
    );
  }
}
