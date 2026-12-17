import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { journeyEntries } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { JourneyClient } from "@/components/journey-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function JourneyContent() {
  await ensureInitialDataSeeded();
  const db = getDb();

  const entries = await db
    .select()
    .from(journeyEntries)
    .orderBy(desc(journeyEntries.occurredAt), desc(journeyEntries.createdAt));

  return <JourneyClient initialEntries={entries} />;
}

export default function JourneyPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <JourneyContent />
    </Suspense>
  );
}
