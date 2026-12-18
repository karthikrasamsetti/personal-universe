import { Suspense } from "react";
import { getCachedJourneyEntries } from "@/lib/cached-data";
import { JourneyClient } from "@/components/journey-client";
import { StreamSkeleton } from "@/components/page-skeleton";

async function JourneyContent() {
  const entries = await getCachedJourneyEntries();
  return <JourneyClient initialEntries={entries} />;
}

export default function JourneyPage() {
  return (
    <Suspense fallback={<StreamSkeleton />}>
      <JourneyContent />
    </Suspense>
  );
}
