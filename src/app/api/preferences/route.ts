import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { userPreferences } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";

const PrefsSchema = z.object({
  displayName: z.string().min(1).optional(),
  defaultCity: z.string().min(1).optional(),
  defaultRegion: z.string().min(1).optional(),
  preferredModel: z.string().min(1).optional(),
  fastModel: z.string().min(1).optional(),
  themeMode: z.enum(["obsidian", "daylight", "saffron"]).optional(),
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
        "google/gemini-4-hydrogen",
      fastModel:
        parsed.fastModel ?? existing?.fastModel ?? "google/gemini-4-neon-fast",
      themeMode: parsed.themeMode ?? existing?.themeMode ?? "obsidian",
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
          "google/gemini-4-hydrogen",
        fastModel:
          parsed.fastModel ?? existing?.fastModel ?? "google/gemini-4-neon-fast",
        themeMode: parsed.themeMode ?? existing?.themeMode ?? "obsidian",
        updatedAt: new Date(),
      },
    })
    .returning();

  return NextResponse.json({ preferences: updated });
}
