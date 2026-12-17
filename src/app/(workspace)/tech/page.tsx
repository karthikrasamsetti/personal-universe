import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { techArticles } from "@/db/schema";
import { TechRadarClient } from "@/components/tech-radar-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function TechContent() {
  const db = getDb();
  const articles = await db
    .select()
    .from(techArticles)
    .orderBy(desc(techArticles.publishedAt))
    .limit(60);

  return <TechRadarClient initialArticles={articles} />;
}

export default function TechPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TechContent />
    </Suspense>
  );
}
