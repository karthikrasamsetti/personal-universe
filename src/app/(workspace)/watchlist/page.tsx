import { Suspense } from "react";
import { getCachedWatchlistItems } from "@/lib/cached-data";
import { WatchlistClient } from "@/components/watchlist-client";
import { CardGridSkeleton } from "@/components/page-skeleton";

async function WatchlistContent() {
  const items = await getCachedWatchlistItems();
  return <WatchlistClient initialItems={items} />;
}

export default function WatchlistPage() {
  return (
    <Suspense fallback={<CardGridSkeleton />}>
      <WatchlistContent />
    </Suspense>
  );
}
