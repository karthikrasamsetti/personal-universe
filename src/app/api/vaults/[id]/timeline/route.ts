import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { timelineEvents } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";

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

  return NextResponse.json({ timeline });
}
