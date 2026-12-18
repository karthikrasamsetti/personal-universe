import { Suspense } from "react";
import { getCachedAiLabStats } from "@/lib/cached-data";
import { AiLabClient } from "@/components/ai-lab-client";
import { ChatSkeleton } from "@/components/page-skeleton";

async function AiLabContent() {
  const stats = await getCachedAiLabStats();

  return (
    <AiLabClient
      initialModel={stats.preferredModel}
      vectorCount={stats.vectorCount}
      vaultCount={stats.vaultCount}
      journeyCount={stats.journeyCount}
      postCount={stats.postCount}
    />
  );
}

export default function AiLabPage() {
  return (
    <Suspense fallback={<ChatSkeleton />}>
      <AiLabContent />
    </Suspense>
  );
}
