import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getCachedVaultDetail } from "@/lib/cached-data";
import { VaultDetailClient } from "@/components/vault-detail-client";
import { DetailSkeleton } from "@/components/page-skeleton";

async function VaultDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getCachedVaultDetail(slug);

  if (!data) {
    notFound();
  }

  return (
    <VaultDetailClient
      initialVault={data.vault}
      initialTimeline={data.timeline}
      initialNews={data.news}
      initialSpots={data.spots}
    />
  );
}

export default function VaultDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      <VaultDetailContent params={params} />
    </Suspense>
  );
}
