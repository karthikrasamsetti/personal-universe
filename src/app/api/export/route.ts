import { NextResponse } from "next/server";
import { getDb } from "@/db";
import {
  dailyHabits,
  habitLogs,
  interestVaults,
  jobListings,
  journeyEntries,
  notesPosts,
  timelineEvents,
  watchlistItems,
} from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const [vaults, timelines, journey, posts, watchlist, habits, logs, jobs] =
    await Promise.all([
      db.select().from(interestVaults),
      db.select().from(timelineEvents),
      db.select().from(journeyEntries),
      db.select().from(notesPosts),
      db.select().from(watchlistItems),
      db.select().from(dailyHabits),
      db.select().from(habitLogs),
      db.select().from(jobListings),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    owner: session.user.email,
    vaults,
    timelines,
    journey,
    posts,
    watchlist,
    habits,
    habitLogs: logs,
    jobs,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="personal-universe-backup-${new Date().toISOString().slice(0, 10)}.json"`,
    },
  });
}
