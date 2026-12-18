import { NextResponse } from "next/server";
import { and, count, eq, lt, sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  interestVaults,
  jobListings,
  journeyEntries,
  knowledgeVectors,
  localSpots,
  newsItems,
  notesPosts,
  pushSubscriptions,
  techArticles,
  userPreferences,
  watchlistItems,
} from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const NEON_FREE_MB = 512;
const BLOB_FREE_FILES_SOFT = 1000;

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();

  const [
    sizeRes,
    [vaultCount],
    [newsCount],
    [jobCount],
    [techCount],
    [postCount],
    [journeyCount],
    [vectorCount],
    [spotCount],
    [watchCount],
    [subCount],
    [prefs],
    vaultRows,
    postRows,
    journeyRows,
  ] = await Promise.all([
    db.execute(
      sql`SELECT pg_database_size(current_database())::bigint AS total_bytes`
    ),
    db.select({ total: count() }).from(interestVaults),
    db.select({ total: count() }).from(newsItems),
    db.select({ total: count() }).from(jobListings),
    db.select({ total: count() }).from(techArticles),
    db.select({ total: count() }).from(notesPosts),
    db.select({ total: count() }).from(journeyEntries),
    db.select({ total: count() }).from(knowledgeVectors),
    db.select({ total: count() }).from(localSpots),
    db.select({ total: count() }).from(watchlistItems),
    db.select({ total: count() }).from(pushSubscriptions),
    db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.id, "owner"))
      .limit(1),
    db
      .select({
        imageUrl: interestVaults.imageUrl,
        coverUrl: interestVaults.coverUrl,
        metadata: interestVaults.metadata,
      })
      .from(interestVaults),
    db.select({ imageUrl: notesPosts.imageUrl }).from(notesPosts),
    db.select({ imageUrl: journeyEntries.imageUrl }).from(journeyEntries),
  ]);

  const firstRow = (sizeRes as unknown as { rows?: Array<Record<string, unknown>> })
    ?.rows?.[0];
  const totalBytes = Number(firstRow?.total_bytes ?? 0);
  const dbUsedMb = Number((totalBytes / (1024 * 1024)).toFixed(2));
  const dbFreePct = Math.min(100, Number(((dbUsedMb / NEON_FREE_MB) * 100).toFixed(1)));

  let blobImageCount = 0;
  let externalImageCount = 0;
  let localImageCount = 0;

  const inspectUrl = (u?: string | null) => {
    if (!u || !u.trim()) return;
    if (u.includes("blob.vercel-storage.com")) {
      blobImageCount++;
    } else if (u.startsWith("/images/")) {
      localImageCount++;
    } else if (/^https?:\/\//i.test(u)) {
      externalImageCount++;
    }
  };

  for (const v of vaultRows) {
    inspectUrl(v.imageUrl);
    inspectUrl(v.coverUrl);
    for (const g of v.metadata?.gallery ?? []) {
      inspectUrl(g.url);
    }
  }
  for (const p of postRows) inspectUrl(p.imageUrl);
  for (const j of journeyRows) inspectUrl(j.imageUrl);

  const todayKey = new Date().toISOString().slice(0, 10);
  const aiRequestsToday =
    prefs && prefs.aiQuotaDate === todayKey ? prefs.aiRequestsToday : 0;

  return NextResponse.json(
    {
      neon: {
        usedMb: dbUsedMb,
        limitMb: NEON_FREE_MB,
        usedPct: dbFreePct,
      },
      images: {
        vercelBlobCount: blobImageCount,
        externalUrlCount: externalImageCount,
        localStaticCount: localImageCount,
        blobSoftCap: BLOB_FREE_FILES_SOFT,
      },
      ai: {
        enabled: prefs?.aiEnabled ?? true,
        requestsToday: aiRequestsToday,
        dailyLimit: prefs?.aiDailyLimit ?? 40,
      },
      tables: {
        vaults: Number(vaultCount?.total ?? 0),
        newsItems: Number(newsCount?.total ?? 0),
        jobs: Number(jobCount?.total ?? 0),
        techArticles: Number(techCount?.total ?? 0),
        posts: Number(postCount?.total ?? 0),
        journey: Number(journeyCount?.total ?? 0),
        vectors: Number(vectorCount?.total ?? 0),
        localSpots: Number(spotCount?.total ?? 0),
        watchlist: Number(watchCount?.total ?? 0),
        pushDevices: Number(subCount?.total ?? 0),
      },
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  if (body?.action !== "prune-old-news") {
    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  }

  const cutoff = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
  const db = getDb();

  const [deletedNews, deletedTech] = await Promise.all([
    db
      .delete(newsItems)
      .where(lt(newsItems.fetchedAt, cutoff))
      .returning({ id: newsItems.id }),
    db
      .delete(techArticles)
      .where(
        and(lt(techArticles.publishedAt, cutoff), eq(techArticles.isBookmarked, false))
      )
      .returning({ id: techArticles.id }),
  ]);

  invalidateCacheTags(CACHE_TAGS.pulse, CACHE_TAGS.tech);

  return NextResponse.json({
    prunedNews: deletedNews.length,
    prunedTech: deletedTech.length,
    cutoffDate: cutoff.toISOString(),
  });
}
