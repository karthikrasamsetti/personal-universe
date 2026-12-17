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

  return (
    <SettingsClient
      initialPrefs={
        prefs ?? {
          displayName: "Karthik",
          defaultCity: "Kakinada",
          defaultRegion: "Andhra Pradesh",
          preferredModel: "google/gemini-4-hydrogen",
          fastModel: "google/gemini-4-neon-fast",
          themeMode: "obsidian",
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
