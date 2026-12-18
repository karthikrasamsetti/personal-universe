import { generateText, Output } from "ai";
import { z } from "zod";
import { getDb } from "@/db";
import { expenseLogs, healthLogs, notesPosts } from "@/db/schema";
import {
  FAST_MODEL,
  consumeAiQuota,
  resolveLanguageModel,
  upsertKnowledgeVector,
} from "@/lib/ai";

const ParsedVoiceSchema = z.object({
  weightKg: z.string().optional(),
  steps: z.number().int().min(0).optional(),
  waterLiters: z.string().optional(),
  mood: z.number().int().min(1).max(5).optional(),
  expenses: z
    .array(
      z.object({
        title: z.string(),
        amount: z.number().int().positive(),
        category: z.enum([
          "food",
          "travel",
          "bills",
          "shopping",
          "health",
          "investment",
          "other",
        ]),
        entryType: z.enum(["expense", "saving"]),
      })
    )
    .optional(),
  noteTitle: z.string().optional(),
  noteContent: z.string().optional(),
  postType: z
    .enum(["learning", "note", "teaching", "improvement", "reaction"])
    .optional(),
});

function deterministicParseVoice(transcript: string): z.infer<typeof ParsedVoiceSchema> {
  const clean = transcript.trim();
  const weightMatch = /(?:weight|weighed|wt)\s*(?:is|was|:)?\s*(\d{2,3}(?:\.\d{1,2})?)\s*(?:kg|kgs)?/i.exec(
    clean
  );
  const stepsMatch = /(\d{3,6})\s*steps/i.exec(clean);
  const waterMatch = /(\d(?:\.\d)?)\s*(?:l|liter|liters|litre|litres)\s*(?:water)?/i.exec(
    clean
  );

  const expenses: Array<{
    title: string;
    amount: number;
    category: "food" | "travel" | "bills" | "shopping" | "health" | "investment" | "other";
    entryType: "expense" | "saving";
  }> = [];

  const spendRegex =
    /(?:(?:spent|paid|bought|expense|saved|invested)\s*(?:rs\.?|inr|₹)?\s*|(?:rs\.?|inr|₹)\s*)(\d{1,7})(?:\s*(?:on|for|in|to|at)\s+([a-z0-9\s-]{2,30})|\s+([a-z][a-z0-9\s-]{1,28}))?/gi;
  let m: RegExpExecArray | null;
  while ((m = spendRegex.exec(clean)) !== null) {
    const amount = Number(m[1]);
    if (!Number.isFinite(amount) || amount <= 0) continue;
    const rawPhrase = m[0].toLowerCase();
    const label = (m[2] || m[3] || "Quick entry").trim().replace(/\s+/g, " ");
    const isSaving = /saved|invested/.test(rawPhrase);
    const cat = isSaving
      ? "investment"
      : /food|lunch|dinner|breakfast|coffee|tea|kaja|snack|zomato|swiggy/.test(label)
        ? "food"
        : /metro|bus|cab|uber|auto|petrol|fuel|train|flight|rapido/.test(label)
          ? "travel"
          : /bill|recharge|wifi|rent|electric|airtel|jio/.test(label)
            ? "bills"
            : /gym|med|doctor|protein|pharmacy/.test(label)
              ? "health"
              : /amazon|flipkart|myntra|clothes|shop/.test(label)
                ? "shopping"
                : "other";
    expenses.push({
      title: label.charAt(0).toUpperCase() + label.slice(1),
      amount,
      category: cat,
      entryType: isSaving ? "saving" : "expense",
    });
  }

  // Fallback for ultra-short "120 tea" or "250 coffee" when no keyword was typed
  if (expenses.length === 0 && !weightMatch && !stepsMatch && !waterMatch) {
    const bareMatch = /^\s*(\d{1,6})\s+([a-z][a-z0-9\s-]{1,30})\s*$/i.exec(clean);
    if (bareMatch) {
      const amount = Number(bareMatch[1]);
      const label = bareMatch[2].trim();
      const cat = /food|lunch|dinner|breakfast|coffee|tea|kaja|snack|zomato|swiggy/i.test(label)
        ? "food"
        : /metro|bus|cab|uber|auto|petrol|fuel|train|rapido/i.test(label)
          ? "travel"
          : /bill|recharge|wifi|rent|electric|airtel|jio/i.test(label)
            ? "bills"
            : /gym|med|doctor|protein/i.test(label)
              ? "health"
              : "other";
      expenses.push({
        title: label.charAt(0).toUpperCase() + label.slice(1),
        amount,
        category: cat,
        entryType: "expense",
      });
    }
  }

  const isLearning = /learn|studied|practiced|playwright|jmeter|k6|ai|rag|qa/i.test(
    clean
  );

  return {
    weightKg: weightMatch?.[1],
    steps: stepsMatch ? Number(stepsMatch[1]) : undefined,
    waterLiters: waterMatch?.[1],
    expenses,
    noteTitle: isLearning
      ? "Voice Learning Log"
      : weightMatch || expenses.length
        ? undefined
        : "Voice Capture Note",
    noteContent: isLearning || (!weightMatch && expenses.length === 0) ? clean : undefined,
    postType: isLearning ? "learning" : "note",
  };
}

export async function processVoiceSmartCapture(transcript: string) {
  const clean = transcript.trim();
  const todayKey = new Date().toISOString().slice(0, 10);
  const db = getDb();

  let parsed = deterministicParseVoice(clean);
  let mode: "ai" | "smart-local" = "smart-local";

  try {
    const quota = await consumeAiQuota();
    if (quota.allowed) {
      const { output } = await generateText({
        model: resolveLanguageModel(FAST_MODEL),
        output: Output.object({ schema: ParsedVoiceSchema }),
        prompt: `Extract structured daily logs from Karthik's spoken check-in.
Extract ONLY what is explicitly mentioned:
- weightKg (e.g. "74.2"), steps (integer), waterLiters (e.g. "2.5"), mood (1-5)
- expenses: array of { title, amount (INR integer), category, entryType ("expense" or "saving") }
- noteTitle & noteContent & postType if he shared a learning, teaching idea, personal reflection, or match/movie thought.
Spoken text: "${clean}"`,
      });
      parsed = output;
      mode = "ai";
    }
  } catch {
    // deterministic fallback already ready
  }

  let savedHealth = null;
  if (parsed.weightKg || parsed.steps || parsed.waterLiters || parsed.mood) {
    const [row] = await db
      .insert(healthLogs)
      .values({
        id: `hl-${crypto.randomUUID()}`,
        logDate: todayKey,
        weightKg: parsed.weightKg ?? "",
        steps: parsed.steps ?? 0,
        waterLiters: parsed.waterLiters ?? "",
        mood: parsed.mood ?? 4,
        note: clean.slice(0, 240),
      })
      .returning();
    savedHealth = row;
  }

  const savedExpenses = [];
  for (const exp of parsed.expenses ?? []) {
    if (!exp.amount || exp.amount <= 0) continue;
    const [row] = await db
      .insert(expenseLogs)
      .values({
        id: `ex-${crypto.randomUUID()}`,
        title: exp.title || "Spend",
        amount: Math.round(exp.amount),
        category: exp.category ?? "other",
        entryType: exp.entryType ?? "expense",
        logDate: todayKey,
        note: clean.slice(0, 200),
      })
      .returning();
    savedExpenses.push(row);
  }

  let savedPost = null;
  if (parsed.noteContent && parsed.noteContent.trim().length > 2) {
    const id = `post-${crypto.randomUUID()}`;
    const [post] = await db
      .insert(notesPosts)
      .values({
        id,
        title: parsed.noteTitle || `Voice Note · ${todayKey}`,
        content: parsed.noteContent.trim(),
        postType: parsed.postType ?? "learning",
        tags: ["voice-capture", todayKey],
      })
      .returning();
    savedPost = post;

    await upsertKnowledgeVector({
      sourceType: "post",
      sourceId: post.id,
      title: post.title || "Voice Note",
      content: post.content,
      metadata: { postType: post.postType },
    });
  }

  return {
    mode,
    savedHealth,
    savedExpenses,
    savedPost,
  };
}
