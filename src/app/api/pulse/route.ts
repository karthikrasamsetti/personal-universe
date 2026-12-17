import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { dailyBriefings, newsItems, userPreferences } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { runDailyPulseRefresh } from "@/lib/pulse";

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureInitialDataSeeded();
  const db = getDb();

  const [news, briefings, prefsList] = await Promise.all([
    db.select().from(newsItems).orderBy(desc(newsItems.publishedAt)).limit(45),
    db
      .select()
      .from(dailyBriefings)
      .orderBy(desc(dailyBriefings.createdAt))
      .limit(1),
    db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.id, "owner"))
      .limit(1),
  ]);

  return NextResponse.json({
    news,
    briefing: briefings[0] ?? null,
    preferences: prefsList[0] ?? null,
  });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let overrideLocation: string | undefined;
  try {
    const body = await request.json().catch(() => ({}));
    if (body?.location && typeof body.location === "string") {
      overrideLocation = body.location;
    }
  } catch {
    // ignore
  }

  const result = await runDailyPulseRefresh(overrideLocation);
  return NextResponse.json(result);
}
