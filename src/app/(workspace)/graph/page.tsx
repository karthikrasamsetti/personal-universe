import { Suspense } from "react";
import { getCachedGraphData } from "@/lib/cached-data";
import { KnowledgeGraphClient } from "@/components/knowledge-graph-client";
import { GraphSkeleton } from "@/components/page-skeleton";

async function GraphContent() {
  const { nodes, edges } = await getCachedGraphData();
  return <KnowledgeGraphClient nodes={nodes} edges={edges} />;
}

export default function GraphPage() {
  return (
    <Suspense fallback={<GraphSkeleton />}>
      <GraphContent />
    </Suspense>
  );
}
