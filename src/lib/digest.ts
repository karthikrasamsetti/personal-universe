import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import {
  dailyHabits,
  expenseLogs,
  habitLogs,
  healthLogs,
  notesPosts,
  userPreferences,
} from "@/db/schema";
import { sendPushNotificationToAll } from "@/lib/web-push";

export async function runNightlyDigest() {
  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const now = new Date();
  // Shift to IST (UTC+5:30) so nightly 9:30 PM IST checks the right calendar day
  const istNow = new Date(now.getTime() + 330 * 60_000);
  const todayKey = istNow.toISOString().slice(0, 10);
  const monthPrefix = todayKey.slice(0, 7);
  const daysInMonth = new Date(
    istNow.getUTCFullYear(),
    istNow.getUTCMonth() + 1,
    0
  ).getDate();
  const daysLeft = Math.max(1, daysInMonth - istNow.getUTCDate() + 1);
  const monthlyBudget = prefs?.monthlyBudget ?? 25000;

  const [monthExpenses, todayPosts, allHabits, todayLogs, latestHealth] =
    await Promise.all([
      db
        .select()
        .from(expenseLogs)
        .where(
          and(
            eq(expenseLogs.entryType, "expense"),
            gte(expenseLogs.logDate, `${monthPrefix}-01`)
          )
        )
        .orderBy(desc(expenseLogs.logDate)),
      db
        .select()
        .from(notesPosts)
        .where(gte(notesPosts.createdAt, new Date(`${todayKey}T00:00:00.000Z`))),
      db.select().from(dailyHabits),
      db.select().from(habitLogs).where(eq(habitLogs.logDate, todayKey)),
      db
        .select()
        .from(healthLogs)
        .orderBy(desc(healthLogs.logDate))
        .limit(1),
    ]);

  const todaySpent = monthExpenses
    .filter((e) => e.logDate === todayKey)
    .reduce((sum, e) => sum + e.amount, 0);
  const monthSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const safeDaily = Math.round(
    Math.max(0, monthlyBudget - monthSpent) / daysLeft
  );

  const habitsDone = todayLogs.filter((l) => l.completed).length;
  const habitsTotal = allHabits.length;
  const latestWeight = latestHealth[0]?.weightKg?.trim() || "";

  const parts = [
    `Safe ₹${safeDaily.toLocaleString("en-IN")}/day`,
    habitsTotal > 0 ? `Habits ${habitsDone}/${habitsTotal}` : "",
    latestWeight ? `Weight ${latestWeight}kg` : "",
    `${todayPosts.length} note(s)`,
  ].filter(Boolean);

  const pushResult = await sendPushNotificationToAll({
    title: `Night Check-In · ₹${todaySpent.toLocaleString("en-IN")} spent today`,
    body: `${parts.join(" · ")}. Tap to wrap up your day.`,
    url: "/quick?tab=note",
  });

  return {
    ok: true,
    todaySpent,
    monthSpent,
    safeDaily,
    habitsDone,
    habitsTotal,
    latestWeight: latestWeight || null,
    todayNotes: todayPosts.length,
    ...pushResult,
  };
}
