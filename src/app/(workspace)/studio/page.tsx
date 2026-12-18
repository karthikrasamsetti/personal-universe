import { Suspense } from "react";
import { getCachedStudioData } from "@/lib/cached-data";
import { StudioClient } from "@/components/studio-client";
import { StreamSkeleton } from "@/components/page-skeleton";

async function StudioContent() {
  const { posts, vaults } = await getCachedStudioData();
  return <StudioClient initialPosts={posts} vaultOptions={vaults} />;
}

export default function StudioPage() {
  return (
    <Suspense fallback={<StreamSkeleton />}>
      <StudioContent />
    </Suspense>
  );
}
