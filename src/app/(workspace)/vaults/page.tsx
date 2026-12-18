import { Suspense } from "react";
import { getCachedVaultsAndTimelines } from "@/lib/cached-data";
import { VaultsClient } from "@/components/vaults-client";
import { CardGridSkeleton } from "@/components/page-skeleton";

async function VaultsContent() {
  const vaultsWithTimeline = await getCachedVaultsAndTimelines();
  return <VaultsClient initialVaults={vaultsWithTimeline} />;
}

export default function VaultsPage() {
  return (
    <Suspense fallback={<CardGridSkeleton />}>
      <VaultsContent />
    </Suspense>
  );
}
