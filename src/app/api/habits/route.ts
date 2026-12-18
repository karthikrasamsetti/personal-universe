import { NextResponse } from "next/server";
import { asc, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { dailyHabits, habitLogs } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const CreateHabitSchema = z.object({
  title: z.string().min(1),
  category: z
    .enum(["learning", "teaching", "health", "mindset", "local"])
    .default("learning"),
  targetNote: z.string().default(""),
});

const ToggleHabitSchema = z.object({
  habitId: z.string().min(1),
  logDate: z.string().optional(),
  completed: z.boolean(),
  note: z.string().optional(),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureInitialDataSeeded();
  const db = getDb();

  const [habits, logs] = await Promise.all([
    db
      .select()
      .from(dailyHabits)
      .where(eq(dailyHabits.isActive, true))
      .orderBy(asc(dailyHabits.sortOrder), asc(dailyHabits.createdAt)),
    db.select().from(habitLogs).orderBy(desc(habitLogs.logDate)).limit(150),
  ]);

  return NextResponse.json({ habits, logs });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = CreateHabitSchema.parse(body);
  const db = getDb();

  const [created] = await db
    .insert(dailyHabits)
    .values({
      id: `habit-${crypto.randomUUID()}`,
      title: parsed.title,
      category: parsed.category,
      targetNote: parsed.targetNote,
      sortOrder: 50,
      isActive: true,
    })
    .returning();

  invalidateCacheTags(CACHE_TAGS.pulse);
  return NextResponse.json({ habit: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = ToggleHabitSchema.parse(body);
  const dateKey = parsed.logDate || new Date().toISOString().slice(0, 10);
  const logId = `${parsed.habitId}:${dateKey}`;
  const db = getDb();

  const [log] = await db
    .insert(habitLogs)
    .values({
      id: logId,
      habitId: parsed.habitId,
      logDate: dateKey,
      completed: parsed.completed,
      note: parsed.note ?? "",
    })
    .onConflictDoUpdate({
      target: habitLogs.id,
      set: {
        completed: parsed.completed,
        note: parsed.note ?? "",
      },
    })
    .returning();

  invalidateCacheTags(CACHE_TAGS.pulse);
  return NextResponse.json({ log });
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
  await db.delete(dailyHabits).where(eq(dailyHabits.id, id));
  invalidateCacheTags(CACHE_TAGS.pulse);
  return NextResponse.json({ deleted: true });
}
