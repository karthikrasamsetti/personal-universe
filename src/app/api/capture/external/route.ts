import { NextResponse } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  expenseLogs,
  healthLogs,
  notesPosts,
  userPreferences,
} from "@/db/schema";
import { processVoiceSmartCapture } from "@/lib/tracker";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const ExternalPayloadSchema = z.object({
  transcript: z.string().min(1).max(3000).optional(),
  mode: z.enum(["smart", "expense", "note", "health"]).optional(),
  amount: z.number().int().positive().optional(),
  title: z.string().optional(),
  category: z.string().optional(),
  dailyStream: z.boolean().optional(),
  weightKg: z.string().optional(),
  steps: z.number().int().min(0).optional(),
});

async function authorizeWebhook(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return { ok: false as const, error: "Missing Bearer token", prefs: null };
  }

  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  if (!prefs?.webhookSecret || token !== prefs.webhookSecret) {
    return { ok: false as const, error: "Invalid webhook token", prefs: null };
  }

  return { ok: true as const, error: null, prefs };
}

export async function GET(request: Request) {
  const auth = await authorizeWebhook(request);
  if (!auth.ok || !auth.prefs) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const db = getDb();
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthPrefix = todayKey.slice(0, 7);
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0
  ).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const monthlyBudget = auth.prefs.monthlyBudget ?? 25000;

  const monthExpenses = await db
    .select()
    .from(expenseLogs)
    .where(
      and(
        eq(expenseLogs.entryType, "expense"),
        gte(expenseLogs.logDate, `${monthPrefix}-01`)
      )
    )
    .orderBy(desc(expenseLogs.logDate), desc(expenseLogs.createdAt));

  const todaySpent = monthExpenses
    .filter((e) => e.logDate === todayKey)
    .reduce((sum, e) => sum + e.amount, 0);
  const monthSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const safeDailyLimit = Math.round(
    Math.max(0, monthlyBudget - monthSpent) / daysLeft
  );

  return NextResponse.json(
    {
      ok: true,
      displayName: auth.prefs.displayName,
      todaySpent,
      monthSpent,
      monthlyBudget,
      safeDailyLimit,
      recentExpenses: monthExpenses.slice(0, 4).map((e) => ({
        id: e.id,
        title: e.title,
        amount: e.amount,
        category: e.category,
        logDate: e.logDate,
      })),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const auth = await authorizeWebhook(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: 401 });
  }

  const parsed = ExternalPayloadSchema.safeParse(
    await request.json().catch(() => null)
  );
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide valid JSON payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const data = parsed.data;

  if (data.mode === "expense" && data.amount && data.title) {
    const [created] = await db
      .insert(expenseLogs)
      .values({
        id: `ex-${crypto.randomUUID()}`,
        title: data.title.trim(),
        amount: Math.round(data.amount),
        category: data.category?.trim() || "food",
        entryType: "expense",
        logDate: todayKey,
        note: "Nothing Phone Popup",
      })
      .returning();
    invalidateCacheTags(CACHE_TAGS.pulse);
    return NextResponse.json({ ok: true, savedExpenses: [created] });
  }

  if (data.mode === "note" && data.transcript) {
    const timeLabel = now.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    });
    const streamId = `daily-stream-${todayKey}`;
    const line = `- **${timeLabel}** — ${data.transcript.trim()}`;

    if (data.dailyStream !== false) {
      const [existing] = await db
        .select()
        .from(notesPosts)
        .where(eq(notesPosts.id, streamId))
        .limit(1);
      const nextContent = existing ? `${existing.content}\n${line}` : line;
      const [saved] = await db
        .insert(notesPosts)
        .values({
          id: streamId,
          title: `Daily Quick Stream · ${todayKey}`,
          content: nextContent,
          postType: "note",
          tags: ["daily-stream", todayKey],
          aiSummary: `Rapid mobile notes for ${todayKey}.`,
          isPinned: false,
        })
        .onConflictDoUpdate({
          target: notesPosts.id,
          set: { content: nextContent, updatedAt: new Date() },
        })
        .returning();
      invalidateCacheTags(CACHE_TAGS.posts, CACHE_TAGS.pulse, CACHE_TAGS.graph);
      return NextResponse.json({ ok: true, savedPost: saved });
    }
  }

  if (data.mode === "health" && (data.weightKg || data.steps !== undefined)) {
    const [created] = await db
      .insert(healthLogs)
      .values({
        id: `hl-${crypto.randomUUID()}`,
        logDate: todayKey,
        weightKg: (data.weightKg ?? "").trim(),
        steps: data.steps ?? 0,
        waterLiters: "",
        mood: 4,
        note: "Nothing Phone Popup",
      })
      .returning();
    invalidateCacheTags(CACHE_TAGS.pulse);
    return NextResponse.json({ ok: true, savedHealth: created });
  }

  if (!data.transcript || data.transcript.trim().length < 2) {
    return NextResponse.json(
      { error: "Provide transcript or structured spend/note/health fields" },
      { status: 400 }
    );
  }

  const result = await processVoiceSmartCapture(data.transcript);
  invalidateCacheTags(CACHE_TAGS.pulse, CACHE_TAGS.posts);
  return NextResponse.json({ ok: true, ...result });
}
