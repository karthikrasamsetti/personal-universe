import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { localSpots } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const SpotSchema = z.object({
  name: z.string().min(1),
  area: z.string().default("Kakinada"),
  category: z.enum(["food", "nature", "hangout", "civic", "travel"]).default("food"),
  notes: z.string().default(""),
  rating: z.number().int().min(1).max(5).default(5),
  visited: z.boolean().default(true),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const spots = await db
    .select()
    .from(localSpots)
    .orderBy(desc(localSpots.createdAt));

  return NextResponse.json({ spots });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = SpotSchema.parse(body);
  const db = getDb();

  const [created] = await db
    .insert(localSpots)
    .values({
      id: `spot-${crypto.randomUUID()}`,
      name: parsed.name,
      area: parsed.area,
      category: parsed.category,
      notes: parsed.notes,
      rating: parsed.rating,
      visited: parsed.visited,
    })
    .returning();

  invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse);
  return NextResponse.json({ spot: created }, { status: 201 });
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
  await db.delete(localSpots).where(eq(localSpots.id, id));
  invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse);
  return NextResponse.json({ deleted: true });
}
