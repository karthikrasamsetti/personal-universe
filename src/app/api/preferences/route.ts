import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { userPreferences } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const PrefsSchema = z.object({
  displayName: z.string().min(1).optional(),
  defaultCity: z.string().min(1).optional(),
  defaultRegion: z.string().min(1).optional(),
  preferredModel: z.string().min(1).optional(),
  fastModel: z.string().min(1).optional(),
  themeMode: z.enum(["obsidian", "daylight", "saffron", "nothing"]).optional(),
  aiEnabled: z.boolean().optional(),
  aiDailyLimit: z.number().int().min(1).max(1000).optional(),
  resetAiQuota: z.boolean().optional(),
  targetWeightKg: z.string().optional(),
  monthlyBudget: z.number().int().min(100).max(10000000).optional(),
  categoryBudgets: z.record(z.string(), z.number().int().min(0)).optional(),
  recurringBills: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        amount: z.number().int().positive(),
        category: z.string().default("bills"),
        entryType: z.enum(["expense", "saving"]).default("expense"),
      })
    )
    .optional(),
  regenerateWebhookSecret: z.boolean().optional(),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureInitialDataSeeded();
  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  return NextResponse.json({ preferences: prefs ?? null });
}

export async function PATCH(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = PrefsSchema.parse(body);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const todayKey = new Date().toISOString().slice(0, 10);
  const nextAiEnabled = parsed.aiEnabled ?? existing?.aiEnabled ?? true;
  const nextAiDailyLimit = parsed.aiDailyLimit ?? existing?.aiDailyLimit ?? 40;
  const nextAiRequestsToday = parsed.resetAiQuota
    ? 0
    : existing?.aiQuotaDate === todayKey
      ? (existing?.aiRequestsToday ?? 0)
      : 0;

  const nextTargetWeightKg =
    parsed.targetWeightKg?.trim() || existing?.targetWeightKg || "72";
  const nextMonthlyBudget =
    parsed.monthlyBudget ?? existing?.monthlyBudget ?? 25000;
  const nextCategoryBudgets =
    parsed.categoryBudgets ?? existing?.categoryBudgets ?? null;
  const nextRecurringBills =
    parsed.recurringBills ?? existing?.recurringBills ?? null;
  const nextWebhookSecret = parsed.regenerateWebhookSecret
    ? `pu_${crypto.randomUUID().replace(/-/g, "")}`
    : existing?.webhookSecret || `pu_${crypto.randomUUID().replace(/-/g, "")}`;

  const [updated] = await db
    .insert(userPreferences)
    .values({
      id: "owner",
      displayName: parsed.displayName ?? existing?.displayName ?? "Karthik",
      defaultCity: parsed.defaultCity ?? existing?.defaultCity ?? "Kakinada",
      defaultRegion:
        parsed.defaultRegion ?? existing?.defaultRegion ?? "Andhra Pradesh",
      preferredModel:
        parsed.preferredModel ??
        existing?.preferredModel ??
        "google/gemini-3.5-flash",
      fastModel:
        parsed.fastModel ?? existing?.fastModel ?? "google/gemini-3.5-flash-lite",
      themeMode: parsed.themeMode ?? existing?.themeMode ?? "obsidian",
      aiEnabled: nextAiEnabled,
      aiDailyLimit: nextAiDailyLimit,
      aiRequestsToday: nextAiRequestsToday,
      aiQuotaDate: todayKey,
      targetWeightKg: nextTargetWeightKg,
      monthlyBudget: nextMonthlyBudget,
      categoryBudgets: nextCategoryBudgets,
      recurringBills: nextRecurringBills,
      webhookSecret: nextWebhookSecret,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userPreferences.id,
      set: {
        displayName: parsed.displayName ?? existing?.displayName ?? "Karthik",
        defaultCity: parsed.defaultCity ?? existing?.defaultCity ?? "Kakinada",
        defaultRegion:
          parsed.defaultRegion ?? existing?.defaultRegion ?? "Andhra Pradesh",
        preferredModel:
          parsed.preferredModel ??
          existing?.preferredModel ??
          "google/gemini-3.5-flash",
        fastModel:
          parsed.fastModel ?? existing?.fastModel ?? "google/gemini-3.5-flash-lite",
        themeMode: parsed.themeMode ?? existing?.themeMode ?? "obsidian",
        aiEnabled: nextAiEnabled,
        aiDailyLimit: nextAiDailyLimit,
        aiRequestsToday: nextAiRequestsToday,
        aiQuotaDate: todayKey,
        targetWeightKg: nextTargetWeightKg,
        monthlyBudget: nextMonthlyBudget,
        categoryBudgets: nextCategoryBudgets,
        recurringBills: nextRecurringBills,
        webhookSecret: nextWebhookSecret,
        updatedAt: new Date(),
      },
    })
    .returning();

  invalidateCacheTags(CACHE_TAGS.preferences, CACHE_TAGS.weather, CACHE_TAGS.pulse);
  return NextResponse.json({ preferences: updated });
}
