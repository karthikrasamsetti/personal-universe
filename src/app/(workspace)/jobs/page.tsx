import { Suspense } from "react";
import { getCachedJobs } from "@/lib/cached-data";
import { JobsClient } from "@/components/jobs-client";
import { CardGridSkeleton } from "@/components/page-skeleton";

async function JobsContent() {
  const jobs = await getCachedJobs();
  return <JobsClient initialJobs={jobs} />;
}

export default function JobsPage() {
  return (
    <Suspense fallback={<CardGridSkeleton />}>
      <JobsContent />
    </Suspense>
  );
}
