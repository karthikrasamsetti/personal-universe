import { Suspense } from "react";
import { asc, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  dailyBriefings,
  dailyHabits,
  habitLogs,
  interestVaults,
  journeyEntries,
  newsItems,
  notesPosts,
  userPreferences,
  watchlistItems,
} from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { getLiveCityWeather } from "@/lib/weather";
import { PulseClient } from "@/components/pulse-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function PulseContent() {
  await ensureInitialDataSeeded();
  const db = getDb();

  const [
    news,
    briefings,
    prefsList,
    vaults,
    [jCount],
    [pCount],
    habits,
    logs,
    watchlist,
  ] = await Promise.all([
    db.select().from(newsItems).orderBy(desc(newsItems.publishedAt)).limit(45),
    db
      .select()
      .from(dailyBriefings)
      .orderBy(desc(dailyBriefings.createdAt))
      .limit(1),
    db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.id, "owner"))
      .limit(1),
    db
      .select({
        id: interestVaults.id,
        slug: interestVaults.slug,
        name: interestVaults.name,
        category: interestVaults.category,
        imageUrl: interestVaults.imageUrl,
        coverUrl: interestVaults.coverUrl,
      })
      .from(interestVaults)
      .where(eq(interestVaults.isArchived, false))
      .orderBy(asc(interestVaults.sortOrder)),
    db.select({ total: count() }).from(journeyEntries),
    db.select({ total: count() }).from(notesPosts),
    db
      .select()
      .from(dailyHabits)
      .where(eq(dailyHabits.isActive, true))
      .orderBy(asc(dailyHabits.sortOrder)),
    db.select().from(habitLogs).orderBy(desc(habitLogs.logDate)).limit(100),
    db.select().from(watchlistItems).orderBy(desc(watchlistItems.createdAt)).limit(6),
  ]);

  const prefs = prefsList[0];
  const city = prefs?.defaultCity ?? "Kakinada";
  const region = prefs?.defaultRegion ?? "Andhra Pradesh";
  const weather = await getLiveCityWeather(city);

  return (
    <PulseClient
      initialNews={news}
      initialBriefing={briefings[0] ?? null}
      defaultLocation={`${city}, ${region}`}
      displayName={prefs?.displayName ?? "Karthik"}
      vaultStrip={vaults}
      counts={{
        vaults: vaults.length,
        journey: Number(jCount?.total ?? 0),
        posts: Number(pCount?.total ?? 0),
      }}
      weather={weather}
      initialHabits={habits}
      initialLogs={logs}
      initialWatchlist={watchlist}
    />
  );
}

export default function PulsePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PulseContent />
    </Suspense>
  );
}
