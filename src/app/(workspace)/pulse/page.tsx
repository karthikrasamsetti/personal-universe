import { Suspense } from "react";
import {
  getCachedPreferences,
  getCachedPulseData,
  getCachedWeather,
} from "@/lib/cached-data";
import { PulseClient } from "@/components/pulse-client";
import { PulseSkeleton } from "@/components/page-skeleton";

async function PulseContent() {
  const [pulseData, prefs] = await Promise.all([
    getCachedPulseData(),
    getCachedPreferences(),
  ]);

  const city = prefs?.defaultCity ?? "Kakinada";
  const region = prefs?.defaultRegion ?? "Andhra Pradesh";
  const weather = await getCachedWeather(city);

  return (
    <PulseClient
      initialNews={pulseData.news}
      initialBriefing={pulseData.briefing}
      defaultLocation={`${city}, ${region}`}
      displayName={prefs?.displayName ?? "Karthik"}
      vaultStrip={pulseData.vaults}
      counts={{
        vaults: pulseData.vaults.length,
        journey: pulseData.journeyCount,
        posts: pulseData.postsCount,
      }}
      weather={weather}
      initialHabits={pulseData.habits}
      initialLogs={pulseData.logs}
      initialWatchlist={pulseData.watchlist}
      initialCountdowns={pulseData.countdowns}
      initialHealth={pulseData.recentHealth}
      initialExpenses={pulseData.recentExpenses}
      targetWeightKg={prefs?.targetWeightKg ?? "72"}
      monthlyBudget={prefs?.monthlyBudget ?? 25000}
      activeDates={pulseData.activeDates}
    />
  );
}

export default function PulsePage() {
  return (
    <Suspense fallback={<PulseSkeleton />}>
      <PulseContent />
    </Suspense>
  );
}
