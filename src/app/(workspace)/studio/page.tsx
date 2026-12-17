import { Suspense } from "react";
import { asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { interestVaults, notesPosts } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { StudioClient } from "@/components/studio-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function StudioContent() {
  await ensureInitialDataSeeded();
  const db = getDb();

  const [posts, vaults] = await Promise.all([
    db
      .select()
      .from(notesPosts)
      .orderBy(desc(notesPosts.isPinned), desc(notesPosts.createdAt)),
    db
      .select({ id: interestVaults.id, name: interestVaults.name })
      .from(interestVaults)
      .orderBy(asc(interestVaults.sortOrder)),
  ]);

  return <StudioClient initialPosts={posts} vaultOptions={vaults} />;
}

export default function StudioPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <StudioContent />
    </Suspense>
  );
}
