import { NextResponse } from "next/server";
import { put } from "@vercel/blob";
import { getDb } from "@/db";
import {
  countdownEvents,
  dailyHabits,
  expenseLogs,
  habitLogs,
  healthLogs,
  interestVaults,
  jobListings,
  journeyEntries,
  localSpots,
  notesPosts,
  techArticles,
  timelineEvents,
  watchlistItems,
} from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";

async function buildExportPayload(ownerEmail: string) {
  const db = getDb();
  const [
    vaults,
    timelines,
    journey,
    posts,
    watchlist,
    habits,
    logs,
    jobs,
    tech,
    countdowns,
    spots,
    healthLogsList,
    expenseLogsList,
  ] = await Promise.all([
    db.select().from(interestVaults),
    db.select().from(timelineEvents),
    db.select().from(journeyEntries),
    db.select().from(notesPosts),
    db.select().from(watchlistItems),
    db.select().from(dailyHabits),
    db.select().from(habitLogs),
    db.select().from(jobListings),
    db.select().from(techArticles),
    db.select().from(countdownEvents),
    db.select().from(localSpots),
    db.select().from(healthLogs),
    db.select().from(expenseLogs),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    owner: ownerEmail,
    vaults,
    timelines,
    journey,
    posts,
    watchlist,
    habits,
    habitLogs: logs,
    jobs,
    tech,
    countdowns,
    spots,
    healthLogs: healthLogsList,
    expenseLogs: expenseLogsList,
  };
}

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await buildExportPayload(session.user.email);

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="personal-universe-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}

export async function POST() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const payload = await buildExportPayload(session.user.email);
    const filename = `backups/personal-universe-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    const blob = await put(filename, JSON.stringify(payload, null, 2), {
      access: "public",
      contentType: "application/json",
    });

    return NextResponse.json({
      url: blob.url,
      pathname: blob.pathname,
      exportedAt: payload.exportedAt,
    });
  } catch (err) {
    console.error("[Export Cloud] Error:", err);
    return NextResponse.json(
      { error: "Cloud snapshot failed. Check BLOB_READ_WRITE_TOKEN." },
      { status: 500 }
    );
  }
}
