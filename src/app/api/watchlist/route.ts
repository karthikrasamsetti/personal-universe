import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { watchlistItems } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const CreateWatchlistSchema = z.object({
  title: z.string().min(1),
  domain: z
    .enum(["tollywood", "cricket", "football", "kabaddi", "tech", "book"])
    .default("tollywood"),
  status: z.enum(["queued", "watching", "completed"]).default("queued"),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  releaseOrDate: z.string().default(""),
  notes: z.string().default(""),
  imageUrl: z.string().default(""),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureInitialDataSeeded();
  const db = getDb();
  const items = await db
    .select()
    .from(watchlistItems)
    .orderBy(desc(watchlistItems.createdAt));

  return NextResponse.json({ items });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = CreateWatchlistSchema.parse(body);
  const db = getDb();

  const [created] = await db
    .insert(watchlistItems)
    .values({
      id: `watch-${crypto.randomUUID()}`,
      title: parsed.title,
      domain: parsed.domain,
      status: parsed.status,
      rating: parsed.rating ?? null,
      releaseOrDate: parsed.releaseOrDate,
      notes: parsed.notes,
      imageUrl: parsed.imageUrl,
    })
    .returning();

  invalidateCacheTags(CACHE_TAGS.watchlist, CACHE_TAGS.pulse, CACHE_TAGS.graph);
  return NextResponse.json({ item: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const id = String(body.id ?? "");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(watchlistItems)
    .where(eq(watchlistItems.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [updated] = await db
    .update(watchlistItems)
    .set({
      status: body.status ?? existing.status,
      rating:
        body.rating !== undefined ? body.rating : existing.rating,
      notes: body.notes ?? existing.notes,
    })
    .where(eq(watchlistItems.id, id))
    .returning();

  invalidateCacheTags(CACHE_TAGS.watchlist, CACHE_TAGS.pulse, CACHE_TAGS.graph);
  return NextResponse.json({ item: updated });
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
  await db.delete(watchlistItems).where(eq(watchlistItems.id, id));
  invalidateCacheTags(CACHE_TAGS.watchlist, CACHE_TAGS.pulse, CACHE_TAGS.graph);
  return NextResponse.json({ deleted: true });
}
