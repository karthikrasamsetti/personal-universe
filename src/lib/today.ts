import { and, desc, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  dailyCheckins,
  dailyHabits,
  dailyTasks,
  expenseLogs,
  habitLogs,
  userPreferences,
} from "@/db/schema";

let _ensured = false;

export function getIstDateKey(offsetDays = 0): string {
  const istMs = Date.now() + 330 * 60_000 + offsetDays * 86_400_000;
  return new Date(istMs).toISOString().slice(0, 10);
}

export async function ensureTodayTables() {
  if (_ensured) return;
  const db = getDb();
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "daily_tasks" (
      "id" text PRIMARY KEY NOT NULL,
      "title" text NOT NULL,
      "domain" text DEFAULT 'office' NOT NULL,
      "priority" text DEFAULT 'normal' NOT NULL,
      "due_date" text NOT NULL,
      "note" text DEFAULT '' NOT NULL,
      "completed" boolean DEFAULT false NOT NULL,
      "completed_at" timestamp,
      "created_at" timestamp DEFAULT now() NOT NULL
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS "daily_checkins" (
      "id" text PRIMARY KEY NOT NULL,
      "win_note" text DEFAULT '' NOT NULL,
      "tomorrow_focus" text DEFAULT '' NOT NULL,
      "confidence" integer DEFAULT 3 NOT NULL,
      "updated_at" timestamp DEFAULT now() NOT NULL
    )
  `);
  _ensured = true;
}

export async function getTodayDashboardData() {
  await ensureTodayTables();
  const db = getDb();
  const todayKey = getIstDateKey(0);
  const sevenDaysAgoKey = getIstDateKey(-6);
  const monthPrefix = todayKey.slice(0, 7);

  const [
    allTasks,
    checkins,
    habits,
    todayHabitLogs,
    monthExpenses,
    prefsRows,
  ] = await Promise.all([
    db
      .select()
      .from(dailyTasks)
      .orderBy(desc(dailyTasks.createdAt))
      .limit(200),
    db
      .select()
      .from(dailyCheckins)
      .where(gte(dailyCheckins.id, sevenDaysAgoKey))
      .orderBy(desc(dailyCheckins.id)),
    db.select().from(dailyHabits).where(eq(dailyHabits.isActive, true)),
    db.select().from(habitLogs).where(eq(habitLogs.logDate, todayKey)),
    db
      .select()
      .from(expenseLogs)
      .where(
        and(
          eq(expenseLogs.entryType, "expense"),
          gte(expenseLogs.logDate, `${monthPrefix}-01`)
        )
      ),
    db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.id, "owner"))
      .limit(1),
  ]);

  const todayTasks = allTasks.filter((t) => t.dueDate === todayKey);
  const carryoverTasks = allTasks.filter(
    (t) => t.dueDate < todayKey && !t.completed
  );
  const upcomingTasks = allTasks.filter(
    (t) => t.dueDate > todayKey && !t.completed
  );

  // Completed in last 7 days for real confidence proof
  const recentCompleted = allTasks.filter(
    (t) => t.completed && t.dueDate >= sevenDaysAgoKey
  );
  const officeDone7d = recentCompleted.filter(
    (t) => t.domain === "office"
  ).length;
  const personalDone7d = recentCompleted.filter(
    (t) => t.domain === "personal"
  ).length;

  // Build 7-day completion bar strip
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const key = getIstDateKey(i - 6);
    const d = new Date(`${key}T00:00:00Z`);
    const label = d.toLocaleDateString("en-IN", {
      weekday: "narrow",
      timeZone: "UTC",
    });
    const completedCount = allTasks.filter(
      (t) => t.completed && t.dueDate === key
    ).length;
    const totalCount = allTasks.filter((t) => t.dueDate === key).length;
    return { date: key, label, completedCount, totalCount };
  });

  const todayCheckin = checkins.find((c) => c.id === todayKey) ?? {
    id: todayKey,
    winNote: "",
    tomorrowFocus: "",
    confidence: 3,
    updatedAt: new Date(),
  };

  const todaySpent = monthExpenses
    .filter((e) => e.logDate === todayKey)
    .reduce((sum, e) => sum + e.amount, 0);
  const monthSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const monthlyBudget = prefsRows[0]?.monthlyBudget ?? 25000;
  const istNow = new Date(Date.now() + 330 * 60_000);
  const daysInMonth = new Date(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth() + 1,
    0
  ).getDate();
  const daysLeft = Math.max(1, daysInMonth - istNow.getUTCDate() + 1);
  const safeDaily = Math.round(
    Math.max(0, monthlyBudget - monthSpent) / daysLeft
  );

  const habitMap = new Map(
    todayHabitLogs.map((l) => [l.habitId, l.completed])
  );
  const habitSummary = {
    total: habits.length,
    done: habits.filter((h) => habitMap.get(h.id)).length,
  };

  return {
    todayKey,
    displayName: prefsRows[0]?.displayName || "Karthik",
    todayTasks: todayTasks.map((t) => ({
      ...t,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
    })),
    carryoverTasks: carryoverTasks.map((t) => ({
      ...t,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
    })),
    upcomingTasks: upcomingTasks.map((t) => ({
      ...t,
      completedAt: t.completedAt ? t.completedAt.toISOString() : null,
      createdAt: t.createdAt.toISOString(),
    })),
    recentCompletedCount: recentCompleted.length,
    officeDone7d,
    personalDone7d,
    weekDays,
    todayCheckin: {
      id: todayCheckin.id,
      winNote: todayCheckin.winNote,
      tomorrowFocus: todayCheckin.tomorrowFocus,
      confidence: todayCheckin.confidence,
    },
    recentCheckins: checkins
      .filter((c) => c.winNote.trim().length > 0)
      .slice(0, 5)
      .map((c) => ({
        id: c.id,
        winNote: c.winNote,
        confidence: c.confidence,
      })),
    budget: { todaySpent, safeDaily, monthSpent, monthlyBudget },
    habitSummary,
  };
}
