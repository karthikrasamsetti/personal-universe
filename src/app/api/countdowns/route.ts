import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { countdownEvents } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const CountdownSchema = z.object({
  title: z.string().min(1),
  category: z
    .enum(["tollywood", "cricket", "football", "kabaddi", "personal"])
    .default("cricket"),
  targetDate: z.string().min(4),
  venueOrNote: z.string().default(""),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const events = await db
    .select()
    .from(countdownEvents)
    .orderBy(asc(countdownEvents.targetDate));
  return NextResponse.json({ events });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = CountdownSchema.parse(body);
  const db = getDb();

  const [created] = await db
    .insert(countdownEvents)
    .values({
      id: `cd-${crypto.randomUUID()}`,
      title: parsed.title,
      category: parsed.category,
      targetDate: parsed.targetDate,
      venueOrNote: parsed.venueOrNote,
    })
    .returning();

  invalidateCacheTags(CACHE_TAGS.pulse);
  return NextResponse.json({ event: created }, { status: 201 });
}

export async function DELETE(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(countdownEvents).where(eq(countdownEvents.id, id));
  invalidateCacheTags(CACHE_TAGS.pulse);
  return NextResponse.json({ deleted: true });
}
