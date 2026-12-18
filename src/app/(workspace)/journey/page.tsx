import { Suspense } from "react";
import { getCachedPortfolioShowcase } from "@/lib/cached-data";
import { JourneyClient } from "@/components/journey-client";
import { StreamSkeleton } from "@/components/page-skeleton";

async function JourneyContent() {
  const { entries, portfolio, github, displayName } =
    await getCachedPortfolioShowcase();

  return (
    <JourneyClient
      initialEntries={entries}
      initialPortfolio={portfolio}
      initialGithub={github}
      displayName={displayName}
    />
  );
}

export default function JourneyPage() {
  return (
    <Suspense fallback={<StreamSkeleton />}>
      <JourneyContent />
    </Suspense>
  );
}
