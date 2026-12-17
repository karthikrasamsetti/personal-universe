import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { jobListings } from "@/db/schema";
import { JobsClient } from "@/components/jobs-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function JobsContent() {
  const db = getDb();
  const jobs = await db
    .select()
    .from(jobListings)
    .orderBy(desc(jobListings.publishedAt))
    .limit(80);

  return <JobsClient initialJobs={jobs} />;
}

export default function JobsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JobsContent />
    </Suspense>
  );
}
