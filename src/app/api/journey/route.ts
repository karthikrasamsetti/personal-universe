import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { journeyEntries } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { upsertKnowledgeVector } from "@/lib/ai";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const JourneySchema = z.object({
  title: z.string().min(1),
  chapter: z.enum(["past", "latest"]).default("latest"),
  category: z.string().default("tech"),
  dateLabel: z.string().default("Present"),
  occurredAt: z.string().optional(),
  summary: z.string().default(""),
  details: z.string().default(""),
  imageUrl: z.string().default(""),
  tags: z.array(z.string()).default([]),
  highlights: z.array(z.string()).default([]),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureInitialDataSeeded();
  const db = getDb();
  const entries = await db
    .select()
    .from(journeyEntries)
    .orderBy(desc(journeyEntries.occurredAt), desc(journeyEntries.createdAt));

  return NextResponse.json({ entries });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = JourneySchema.parse(body);
    const db = getDb();
    const id = `journey-${crypto.randomUUID()}`;

    const [created] = await db
      .insert(journeyEntries)
      .values({
        id,
        title: parsed.title,
        chapter: parsed.chapter,
        category: parsed.category,
        dateLabel: parsed.dateLabel,
        occurredAt: parsed.occurredAt ? new Date(parsed.occurredAt) : new Date(),
        summary: parsed.summary,
        details: parsed.details,
        imageUrl: parsed.imageUrl,
        tags: parsed.tags,
        highlights: parsed.highlights,
      })
      .returning();

    await upsertKnowledgeVector({
      sourceType: "journey",
      sourceId: created.id,
      title: `My Journey (${created.chapter}): ${created.title}`,
      content: `${created.dateLabel} | ${created.category}\n${created.summary}\n${created.details}\nHighlights: ${created.highlights.join(", ")}`,
      metadata: { chapter: created.chapter, category: created.category },
    });

    invalidateCacheTags(CACHE_TAGS.journey, CACHE_TAGS.pulse, CACHE_TAGS.graph);
    return NextResponse.json({ entry: created }, { status: 201 });
  } catch (err) {
    console.error("[Journey POST] Error:", err);
    return NextResponse.json(
      { error: "Failed to save journey milestone" },
      { status: 500 }
    );
  }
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
  await db.delete(journeyEntries).where(eq(journeyEntries.id, id));
  invalidateCacheTags(CACHE_TAGS.journey, CACHE_TAGS.pulse, CACHE_TAGS.graph);
  return NextResponse.json({ deleted: true });
}
