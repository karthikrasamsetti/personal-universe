import { Suspense } from "react";
import { notFound } from "next/navigation";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { interestVaults, newsItems, timelineEvents } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { VaultDetailClient } from "@/components/vault-detail-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function VaultDetailContent({ slug }: { slug: string }) {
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

  const [timeline, news] = await Promise.all([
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
  ]);

  return (
    <VaultDetailClient
      initialVault={vault}
      initialTimeline={timeline}
      initialNews={news}
    />
  );
}

export default async function VaultDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return (
    <Suspense fallback={<PageSkeleton />}>
      <VaultDetailContent slug={slug} />
    </Suspense>
  );
}
