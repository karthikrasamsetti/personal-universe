import { Suspense } from "react";
import { requireOwnerSession } from "@/lib/session";
import { getCachedPreferences, getCachedWeather } from "@/lib/cached-data";
import { AppShell } from "@/components/app-shell";
import { WorkspaceShellSkeleton } from "@/components/page-skeleton";

async function WorkspaceGuard({ children }: { children: React.ReactNode }) {
  const session = await requireOwnerSession();
  const prefs = await getCachedPreferences();

  const city = prefs?.defaultCity ?? "Kakinada";
  const region = prefs?.defaultRegion ?? "Andhra Pradesh";
  const weather = await getCachedWeather(city);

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
    <Suspense fallback={<WorkspaceShellSkeleton />}>
      <WorkspaceGuard>{children}</WorkspaceGuard>
    </Suspense>
  );
}
