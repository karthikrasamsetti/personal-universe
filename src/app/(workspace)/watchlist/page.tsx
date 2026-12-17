import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { watchlistItems } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { WatchlistClient } from "@/components/watchlist-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function WatchlistContent() {
  await ensureInitialDataSeeded();
  const db = getDb();

  const items = await db
    .select()
    .from(watchlistItems)
    .orderBy(desc(watchlistItems.createdAt));

  return <WatchlistClient initialItems={items} />;
}

export default function WatchlistPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WatchlistContent />
    </Suspense>
  );
}
