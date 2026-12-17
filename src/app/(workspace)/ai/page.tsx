import { Suspense } from "react";
import { count, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  interestVaults,
  journeyEntries,
  knowledgeVectors,
  notesPosts,
  userPreferences,
} from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { AiLabClient } from "@/components/ai-lab-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function AiLabContent() {
  await ensureInitialDataSeeded();
  const db = getDb();

  const [[vecCount], [vCount], [jCount], [pCount], [prefs]] =
    await Promise.all([
      db.select({ total: count() }).from(knowledgeVectors),
      db.select({ total: count() }).from(interestVaults),
      db.select({ total: count() }).from(journeyEntries),
      db.select({ total: count() }).from(notesPosts),
      db
        .select()
        .from(userPreferences)
        .where(eq(userPreferences.id, "owner"))
        .limit(1),
    ]);

  return (
    <AiLabClient
      initialModel={prefs?.preferredModel ?? undefined}
      vectorCount={Number(vecCount?.total ?? 0)}
      vaultCount={Number(vCount?.total ?? 0)}
      journeyCount={Number(jCount?.total ?? 0)}
      postCount={Number(pCount?.total ?? 0)}
    />
  );
}

export default function AiLabPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AiLabContent />
    </Suspense>
  );
}
