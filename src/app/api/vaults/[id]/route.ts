import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { interestVaults, newsItems, timelineEvents } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { upsertKnowledgeVector } from "@/lib/ai";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const UpdateVaultSchema = z.object({
  name: z.string().min(1).optional(),
  category: z.string().optional(),
  entityType: z.string().optional(),
  tagline: z.string().optional(),
  summary: z.string().optional(),
  imageUrl: z.string().optional(),
  coverUrl: z.string().optional(),
  nivritiStatus: z.string().optional(),
  nivritiNotes: z.string().optional(),
  newsQuery: z.string().optional(),
  isPinned: z.boolean().optional(),
  isArchived: z.boolean().optional(),
  metadata: z
    .object({
      roleOrPosition: z.string().optional(),
      origin: z.string().optional(),
      keyStats: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
      tags: z.array(z.string()).optional(),
      imageFocus: z.enum(["top", "center", "contain"]).optional(),
      watchlist: z.array(z.string()).optional(),
    })
    .optional(),
  addTimelineEvent: z
    .object({
      eraOrYear: z.string(),
      title: z.string(),
      description: z.string().default(""),
      milestoneType: z.string().default("milestone"),
      sortOrder: z.number().optional(),
    })
    .optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  const [vault] = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.id, id))
    .limit(1);

  if (!vault) {
    return NextResponse.json({ error: "Vault not found" }, { status: 404 });
  }

  const timeline = await db
    .select()
    .from(timelineEvents)
    .where(eq(timelineEvents.vaultId, id))
    .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id));

  const news = await db
    .select()
    .from(newsItems)
    .where(eq(newsItems.vaultId, id))
    .orderBy(desc(newsItems.publishedAt))
    .limit(12);

  return NextResponse.json({ vault, timeline, news });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = UpdateVaultSchema.parse(body);
  const db = getDb();

  const [existing] = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Vault not found" }, { status: 404 });
  }

  if (parsed.addTimelineEvent) {
    const existingEvents = await db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.vaultId, id));

    await db.insert(timelineEvents).values({
      vaultId: id,
      eraOrYear: parsed.addTimelineEvent.eraOrYear,
      title: parsed.addTimelineEvent.title,
      description: parsed.addTimelineEvent.description,
      milestoneType: parsed.addTimelineEvent.milestoneType,
      sortOrder:
        parsed.addTimelineEvent.sortOrder ?? existingEvents.length + 1,
    });
  }

  const [updated] = await db
    .update(interestVaults)
    .set({
      name: parsed.name ?? existing.name,
      category: parsed.category ?? existing.category,
      entityType: parsed.entityType ?? existing.entityType,
      tagline: parsed.tagline ?? existing.tagline,
      summary: parsed.summary ?? existing.summary,
      imageUrl: parsed.imageUrl ?? existing.imageUrl,
      coverUrl: parsed.coverUrl ?? existing.coverUrl,
      nivritiStatus: parsed.nivritiStatus ?? existing.nivritiStatus,
      nivritiNotes: parsed.nivritiNotes ?? existing.nivritiNotes,
      newsQuery: parsed.newsQuery ?? existing.newsQuery,
      isPinned: parsed.isPinned ?? existing.isPinned,
      isArchived: parsed.isArchived ?? existing.isArchived,
      metadata: parsed.metadata
        ? { ...existing.metadata, ...parsed.metadata }
        : existing.metadata,
      updatedAt: new Date(),
    })
    .where(eq(interestVaults.id, id))
    .returning();

  const allEvents = await db
    .select()
    .from(timelineEvents)
    .where(eq(timelineEvents.vaultId, id))
    .orderBy(asc(timelineEvents.sortOrder));

  await upsertKnowledgeVector({
    sourceType: "vault",
    sourceId: updated.id,
    title: `${updated.name} (${updated.category})`,
    content: `${updated.tagline}\n${updated.summary}\nNivriti: ${updated.nivritiStatus} - ${updated.nivritiNotes}\nTimeline: ${allEvents
      .map((t) => `${t.eraOrYear}: ${t.title} - ${t.description}`)
      .join(" | ")}`,
    metadata: { category: updated.category, slug: updated.slug },
  });

  invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse, CACHE_TAGS.graph);
  return NextResponse.json({ vault: updated, timeline: allEvents });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const db = getDb();

  await db.delete(interestVaults).where(eq(interestVaults.id, id));
  invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse, CACHE_TAGS.graph);
  return NextResponse.json({ deleted: true });
}
