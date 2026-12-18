import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { timelineEvents } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const UpdateMilestoneSchema = z.object({
  eventId: z.number().int().positive(),
  eraOrYear: z.string().min(1),
  title: z.string().min(1),
  description: z.string().optional().default(""),
  milestoneType: z.string().optional().default("milestone"),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const parsed = UpdateMilestoneSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid milestone payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  const { eventId, eraOrYear, title, description, milestoneType } = parsed.data;

  const [updated] = await db
    .update(timelineEvents)
    .set({
      eraOrYear: eraOrYear.trim(),
      title: title.trim(),
      description: description.trim(),
      milestoneType: milestoneType.trim() || "milestone",
    })
    .where(and(eq(timelineEvents.id, eventId), eq(timelineEvents.vaultId, id)))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
  }

  const timeline = await db
    .select()
    .from(timelineEvents)
    .where(eq(timelineEvents.vaultId, id))
    .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id));

  invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse);
  return NextResponse.json({ updated, timeline });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(req.url);
  const eventId = Number(searchParams.get("eventId"));

  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid eventId" }, { status: 400 });
  }

  const db = getDb();
  await db
    .delete(timelineEvents)
    .where(and(eq(timelineEvents.id, eventId), eq(timelineEvents.vaultId, id)));

  const timeline = await db
    .select()
    .from(timelineEvents)
    .where(eq(timelineEvents.vaultId, id))
    .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id));

  invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse);
  return NextResponse.json({ timeline });
}

const ReorderSchema = z.object({
  eventId: z.number().int().positive(),
  direction: z.enum(["up", "down"]),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const parsed = ReorderSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid reorder payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(timelineEvents)
    .where(eq(timelineEvents.vaultId, id))
    .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id));

  const idx = rows.findIndex((r) => r.id === parsed.data.eventId);
  if (idx === -1) {
    return NextResponse.json({ error: "Milestone not found" }, { status: 404 });
  }

  const swapIdx = parsed.data.direction === "up" ? idx - 1 : idx + 1;
  if (swapIdx >= 0 && swapIdx < rows.length) {
    const reordered = [...rows];
    const [moved] = reordered.splice(idx, 1);
    reordered.splice(swapIdx, 0, moved);

    await Promise.all(
      reordered.map((item, position) =>
        db
          .update(timelineEvents)
          .set({ sortOrder: position + 1 })
          .where(
            and(eq(timelineEvents.id, item.id), eq(timelineEvents.vaultId, id))
          )
      )
    );
  }

  const timeline = await db
    .select()
    .from(timelineEvents)
    .where(eq(timelineEvents.vaultId, id))
    .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id));

  invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse);
  return NextResponse.json({ timeline });
}
