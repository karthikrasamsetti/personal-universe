import { Suspense } from "react";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  countdownEvents,
  dailyBriefings,
  dailyHabits,
  expenseLogs,
  habitLogs,
  healthLogs,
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
    allJourney,
    allPosts,
    habits,
    logs,
    watchlist,
    countdowns,
    recentHealth,
    recentExpenses,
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
    db.select({ occurredAt: journeyEntries.occurredAt }).from(journeyEntries),
    db.select({ createdAt: notesPosts.createdAt }).from(notesPosts),
    db
      .select()
      .from(dailyHabits)
      .where(eq(dailyHabits.isActive, true))
      .orderBy(asc(dailyHabits.sortOrder)),
    db.select().from(habitLogs).orderBy(desc(habitLogs.logDate)).limit(150),
    db.select().from(watchlistItems).orderBy(desc(watchlistItems.createdAt)).limit(6),
    db.select().from(countdownEvents).orderBy(asc(countdownEvents.targetDate)),
    db
      .select()
      .from(healthLogs)
      .orderBy(desc(healthLogs.logDate), desc(healthLogs.createdAt))
      .limit(30),
    db
      .select()
      .from(expenseLogs)
      .orderBy(desc(expenseLogs.logDate), desc(expenseLogs.createdAt))
      .limit(40),
  ]);

  // Aggregate 30-day activity counts
  const dateCounts = new Map<string, number>();
  for (const l of logs) {
    if (l.completed) {
      dateCounts.set(l.logDate, (dateCounts.get(l.logDate) ?? 0) + 1);
    }
  }
  for (const p of allPosts) {
    const key = p.createdAt.toISOString().slice(0, 10);
    dateCounts.set(key, (dateCounts.get(key) ?? 0) + 1);
  }
  for (const j of allJourney) {
    const key = j.occurredAt.toISOString().slice(0, 10);
    dateCounts.set(key, (dateCounts.get(key) ?? 0) + 1);
  }
  const activeDates = Array.from(dateCounts.entries()).map(([date, c]) => ({
    date,
    count: c,
  }));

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
        journey: allJourney.length,
        posts: allPosts.length,
      }}
      weather={weather}
      initialHabits={habits}
      initialLogs={logs}
      initialWatchlist={watchlist}
      initialCountdowns={countdowns}
      initialHealth={recentHealth}
      initialExpenses={recentExpenses}
      targetWeightKg={prefs?.targetWeightKg ?? "72"}
      monthlyBudget={prefs?.monthlyBudget ?? 25000}
      activeDates={activeDates}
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
