import { NextResponse } from "next/server";
import { count, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { pushSubscriptions, userPreferences } from "@/db/schema";
import { ALL_CACHE_TAGS } from "@/lib/cache-tags";

export async function GET() {
  const startedAt = Date.now();
  let dbStatus: "healthy" | "degraded" = "healthy";
  let dbLatencyMs = 0;
  let pushSubscriberCount = 0;
  let aiEnabled = true;

  try {
    const db = getDb();
    await db.execute(sql`SELECT 1`);
    dbLatencyMs = Date.now() - startedAt;

    const [[subCount], [prefs]] = await Promise.all([
      db.select({ total: count() }).from(pushSubscriptions),
      db.select({ aiEnabled: userPreferences.aiEnabled }).from(userPreferences).limit(1),
    ]);
    pushSubscriberCount = Number(subCount?.total ?? 0);
    aiEnabled = prefs?.aiEnabled ?? true;
  } catch {
    dbStatus = "degraded";
    dbLatencyMs = Date.now() - startedAt;
  }

  return NextResponse.json(
    {
      ok: dbStatus === "healthy",
      service: "personal-universe",
      timestamp: new Date().toISOString(),
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
      },
      architecture: {
        framework: "Next.js 16 (Cache Components + Partial Prefetching)",
        cacheTags: ALL_CACHE_TAGS,
        schedule: "0 7,19 * * * (Asia/Kolkata)",
        aiEnabled,
        pushSubscriberCount,
      },
    },
    {
      status: dbStatus === "healthy" ? 200 : 503,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
