import { NextResponse } from "next/server";
import { and, desc, eq, gte } from "drizzle-orm";
import { getDb } from "@/db";
import { expenseLogs, notesPosts, userPreferences } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { sendPushNotificationToAll } from "@/lib/web-push";

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const authorizedByWebhook =
    Boolean(token) && Boolean(prefs?.webhookSecret) && token === prefs?.webhookSecret;

  if (!session && !authorizedByWebhook) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthPrefix = todayKey.slice(0, 7);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);
  const monthlyBudget = prefs?.monthlyBudget ?? 25000;

  const [monthExpenses, todayPosts] = await Promise.all([
    db
      .select()
      .from(expenseLogs)
      .where(and(eq(expenseLogs.entryType, "expense"), gte(expenseLogs.logDate, `${monthPrefix}-01`)))
      .orderBy(desc(expenseLogs.logDate)),
    db
      .select()
      .from(notesPosts)
      .where(gte(notesPosts.createdAt, new Date(`${todayKey}T00:00:00.000Z`))),
  ]);

  const todaySpent = monthExpenses
    .filter((e) => e.logDate === todayKey)
    .reduce((sum, e) => sum + e.amount, 0);
  const monthSpent = monthExpenses.reduce((sum, e) => sum + e.amount, 0);
  const safeDaily = Math.round(Math.max(0, monthlyBudget - monthSpent) / daysLeft);

  const pushResult = await sendPushNotificationToAll({
    title: `Night Check-In · ₹${todaySpent.toLocaleString("en-IN")} spent today`,
    body: `Safe limit: ₹${safeDaily.toLocaleString("en-IN")}/day · ${todayPosts.length} note(s) today. Tap to log spend or note.`,
    url: "/quick?tab=spend",
  });

  return NextResponse.json({
    ok: true,
    todaySpent,
    monthSpent,
    safeDaily,
    todayNotes: todayPosts.length,
    ...pushResult,
  });
}
