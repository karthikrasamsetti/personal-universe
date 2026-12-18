import { Suspense } from "react";
import { getCachedTechArticles } from "@/lib/cached-data";
import { TechRadarClient } from "@/components/tech-radar-client";
import { CardGridSkeleton } from "@/components/page-skeleton";

async function TechContent() {
  const articles = await getCachedTechArticles();
  return <TechRadarClient initialArticles={articles} />;
}

export default function TechPage() {
  return (
    <Suspense fallback={<CardGridSkeleton />}>
      <TechContent />
    </Suspense>
  );
}
