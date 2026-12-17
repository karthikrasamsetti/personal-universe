import { Suspense } from "react";
import { eq } from "drizzle-orm";
import { requireOwnerSession } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { getDb } from "@/db";
import { userPreferences } from "@/db/schema";
import { getLiveCityWeather } from "@/lib/weather";
import { AppShell } from "@/components/app-shell";

async function WorkspaceGuard({ children }: { children: React.ReactNode }) {
  const session = await requireOwnerSession();
  await ensureInitialDataSeeded();
  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const city = prefs?.defaultCity ?? "Kakinada";
  const region = prefs?.defaultRegion ?? "Andhra Pradesh";
  const weather = await getLiveCityWeather(city);

  return (
    <AppShell
      userName={prefs?.displayName || session.user.name || "Karthik"}
      locationLabel={`${city}, ${region}`}
      initialTheme={prefs?.themeMode ?? "obsidian"}
      weather={weather}
    >
      {children}
    </AppShell>
  );
}

export default function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-secondary)]">
          Loading Personal Universe...
        </div>
      }
    >
      <WorkspaceGuard>{children}</WorkspaceGuard>
    </Suspense>
  );
}
