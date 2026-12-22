import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { dailyCheckins, dailyTasks } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import {
  ensureTodayTables,
  getIstDateKey,
  getTodayDashboardData,
} from "@/lib/today";

const CreateTaskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  domain: z.enum(["office", "personal"]).default("office"),
  priority: z.enum(["must", "normal"]).default("normal"),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  note: z.string().max(500).optional(),
});

const PatchTaskSchema = z.object({
  id: z.string().min(1),
  completed: z.boolean().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  domain: z.enum(["office", "personal"]).optional(),
  priority: z.enum(["must", "normal"]).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  note: z.string().max(500).optional(),
});

const CheckinSchema = z.object({
  type: z.literal("checkin"),
  winNote: z.string().max(400).default(""),
  tomorrowFocus: z.string().max(300).default(""),
  confidence: z.number().int().min(1).max(5).default(3),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getTodayDashboardData();
  return NextResponse.json(data);
}

export async function POST(req: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureTodayTables();
  const body = await req.json().catch(() => null);
  const db = getDb();

  // Save or update today's confidence & win reflection
  if (body?.type === "checkin") {
    const parsed = CheckinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid reflection" }, { status: 400 });
    }
    const todayKey = getIstDateKey(0);
    await db
      .insert(dailyCheckins)
      .values({
        id: todayKey,
        winNote: parsed.data.winNote.trim(),
        tomorrowFocus: parsed.data.tomorrowFocus.trim(),
        confidence: parsed.data.confidence,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: dailyCheckins.id,
        set: {
          winNote: parsed.data.winNote.trim(),
          tomorrowFocus: parsed.data.tomorrowFocus.trim(),
          confidence: parsed.data.confidence,
          updatedAt: new Date(),
        },
      });
    return NextResponse.json({
      ok: true,
      checkin: {
        id: todayKey,
        winNote: parsed.data.winNote.trim(),
        tomorrowFocus: parsed.data.tomorrowFocus.trim(),
        confidence: parsed.data.confidence,
      },
    });
  }

  const parsed = CreateTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid task payload" }, { status: 400 });
  }

  const id = `task-${crypto.randomUUID().slice(0, 8)}`;
  const [created] = await db
    .insert(dailyTasks)
    .values({
      id,
      title: parsed.data.title,
      domain: parsed.data.domain,
      priority: parsed.data.priority,
      dueDate: parsed.data.dueDate ?? getIstDateKey(0),
      note: parsed.data.note?.trim() ?? "",
      completed: false,
    })
    .returning();

  return NextResponse.json({
    ok: true,
    task: {
      ...created,
      completedAt: null,
      createdAt: created.createdAt.toISOString(),
    },
  });
}

export async function PATCH(req: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureTodayTables();
  const body = await req.json().catch(() => null);
  const parsed = PatchTaskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid update" }, { status: 400 });
  }

  const db = getDb();
  const updates: Record<string, unknown> = {};
  if (parsed.data.title !== undefined) updates.title = parsed.data.title;
  if (parsed.data.domain !== undefined) updates.domain = parsed.data.domain;
  if (parsed.data.priority !== undefined) updates.priority = parsed.data.priority;
  if (parsed.data.dueDate !== undefined) updates.dueDate = parsed.data.dueDate;
  if (parsed.data.note !== undefined) updates.note = parsed.data.note.trim();
  if (parsed.data.completed !== undefined) {
    updates.completed = parsed.data.completed;
    updates.completedAt = parsed.data.completed ? new Date() : null;
  }

  const [updated] = await db
    .update(dailyTasks)
    .set(updates)
    .where(eq(dailyTasks.id, parsed.data.id))
    .returning();

  if (!updated) {
    return NextResponse.json({ error: "Task not found" }, { status: 404 });
  }

  return NextResponse.json({
    ok: true,
    task: {
      ...updated,
      completedAt: updated.completedAt ? updated.completedAt.toISOString() : null,
      createdAt: updated.createdAt.toISOString(),
    },
  });
}

export async function DELETE(req: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureTodayTables();
  const url = new URL(req.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(dailyTasks).where(eq(dailyTasks.id, id));
  return NextResponse.json({ ok: true });
}
