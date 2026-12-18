import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { expenseLogs, healthLogs } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { processVoiceSmartCapture } from "@/lib/tracker";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const HealthSchema = z.object({
  type: z.literal("health"),
  logDate: z.string().optional(),
  weightKg: z.string().optional().default(""),
  steps: z.number().int().min(0).optional().default(0),
  waterLiters: z.string().optional().default(""),
  mood: z.number().int().min(1).max(5).optional().default(4),
  note: z.string().optional().default(""),
});

const ExpenseSchema = z.object({
  type: z.literal("expense"),
  logDate: z.string().optional(),
  title: z.string().min(1),
  amount: z.number().int().positive(),
  category: z.string().optional().default("food"),
  entryType: z.enum(["expense", "saving"]).optional().default("expense"),
  note: z.string().optional().default(""),
});

const VoiceSmartSchema = z.object({
  type: z.literal("voice-smart"),
  transcript: z.string().min(2),
});

const TrackerPostSchema = z.discriminatedUnion("type", [
  HealthSchema,
  ExpenseSchema,
  VoiceSmartSchema,
]);

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const [health, expenses] = await Promise.all([
    db
      .select()
      .from(healthLogs)
      .orderBy(desc(healthLogs.logDate), desc(healthLogs.createdAt))
      .limit(30),
    db
      .select()
      .from(expenseLogs)
      .orderBy(desc(expenseLogs.logDate), desc(expenseLogs.createdAt))
      .limit(50),
  ]);

  return NextResponse.json({ health, expenses });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = TrackerPostSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid tracker payload" }, { status: 400 });
  }

  const db = getDb();
  const todayKey = new Date().toISOString().slice(0, 10);

  if (parsed.data.type === "health") {
    const [created] = await db
      .insert(healthLogs)
      .values({
        id: `hl-${crypto.randomUUID()}`,
        logDate: parsed.data.logDate || todayKey,
        weightKg: parsed.data.weightKg.trim(),
        steps: parsed.data.steps,
        waterLiters: parsed.data.waterLiters.trim(),
        mood: parsed.data.mood,
        note: parsed.data.note.trim(),
      })
      .returning();
    invalidateCacheTags(CACHE_TAGS.pulse);
    return NextResponse.json({ health: created });
  }

  if (parsed.data.type === "expense") {
    const [created] = await db
      .insert(expenseLogs)
      .values({
        id: `ex-${crypto.randomUUID()}`,
        logDate: parsed.data.logDate || todayKey,
        title: parsed.data.title.trim(),
        amount: parsed.data.amount,
        category: parsed.data.category,
        entryType: parsed.data.entryType,
        note: parsed.data.note.trim(),
      })
      .returning();
    invalidateCacheTags(CACHE_TAGS.pulse);
    return NextResponse.json({ expense: created });
  }

  const smartResult = await processVoiceSmartCapture(parsed.data.transcript);
  invalidateCacheTags(CACHE_TAGS.pulse, CACHE_TAGS.posts);
  return NextResponse.json(smartResult);
}

export async function DELETE(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type");
  const id = searchParams.get("id");
  if (!id || (type !== "health" && type !== "expense")) {
    return NextResponse.json({ error: "Invalid params" }, { status: 400 });
  }

  const db = getDb();
  if (type === "health") {
    await db.delete(healthLogs).where(eq(healthLogs.id, id));
  } else {
    await db.delete(expenseLogs).where(eq(expenseLogs.id, id));
  }

  invalidateCacheTags(CACHE_TAGS.pulse);
  return NextResponse.json({ deleted: true });
}
