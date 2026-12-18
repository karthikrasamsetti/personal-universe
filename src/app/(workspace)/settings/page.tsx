import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { userPreferences } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { SettingsClient } from "@/components/settings-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function SettingsContent() {
  await ensureInitialDataSeeded();
  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const todayKey = new Date().toISOString().slice(0, 10);
  const requestsToday =
    prefs && prefs.aiQuotaDate === todayKey ? prefs.aiRequestsToday : 0;

  return (
    <SettingsClient
      initialPrefs={
        prefs
          ? {
              ...prefs,
              aiRequestsToday: requestsToday,
            }
          : {
              displayName: "Karthik",
              defaultCity: "Kakinada",
              defaultRegion: "Andhra Pradesh",
              preferredModel: "google/gemini-3.5-flash",
              fastModel: "google/gemini-3.5-flash-lite",
              themeMode: "obsidian",
              aiEnabled: true,
              aiDailyLimit: 40,
              aiRequestsToday: 0,
              targetWeightKg: "72",
              monthlyBudget: 25000,
              webhookSecret: "",
            }
      }
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
