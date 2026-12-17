import { Suspense } from "react";
import { asc } from "drizzle-orm";
import { getDb } from "@/db";
import { interestVaults, timelineEvents } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { VaultsClient } from "@/components/vaults-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function VaultsContent() {
  await ensureInitialDataSeeded();
  const db = getDb();

  const [vaults, events] = await Promise.all([
    db
      .select()
      .from(interestVaults)
      .orderBy(asc(interestVaults.sortOrder), asc(interestVaults.name)),
    db
      .select()
      .from(timelineEvents)
      .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id)),
  ]);

  const byVault = new Map<string, typeof events>();
  for (const ev of events) {
    const arr = byVault.get(ev.vaultId) ?? [];
    arr.push(ev);
    byVault.set(ev.vaultId, arr);
  }

  return (
    <VaultsClient
      initialVaults={vaults.map((v) => ({
        ...v,
        timeline: byVault.get(v.id) ?? [],
      }))}
    />
  );
}

export default function VaultsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VaultsContent />
    </Suspense>
  );
}
