import { Suspense } from "react";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { interestVaults, localSpots, newsItems, timelineEvents } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { VaultDetailClient } from "@/components/vault-detail-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function VaultDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await ensureInitialDataSeeded();
  const db = getDb();

  const [vault] = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.slug, slug))
    .limit(1);

  if (!vault) {
    notFound();
  }

  const [timeline, news, spots] = await Promise.all([
    db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.vaultId, vault.id))
      .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id)),
    db
      .select()
      .from(newsItems)
      .where(eq(newsItems.vaultId, vault.id))
      .orderBy(desc(newsItems.publishedAt))
      .limit(12),
    vault.category === "local"
      ? db.select().from(localSpots).orderBy(desc(localSpots.createdAt))
      : Promise.resolve([]),
  ]);

  return (
    <VaultDetailClient
      initialVault={vault}
      initialTimeline={timeline}
      initialNews={news}
      initialSpots={spots}
    />
  );
}

export default function VaultDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VaultDetailContent params={params} />
    </Suspense>
  );
}
