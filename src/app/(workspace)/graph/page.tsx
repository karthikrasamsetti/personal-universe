import { Suspense } from "react";
import { asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import {
  interestVaults,
  journeyEntries,
  notesPosts,
  watchlistItems,
} from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { KnowledgeGraphClient } from "@/components/knowledge-graph-client";
import { PageSkeleton } from "@/components/page-skeleton";

function polar(cx: number, cy: number, r: number, index: number, total: number) {
  const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2;
  return {
    x: Math.round(cx + Math.cos(angle) * r),
    y: Math.round(cy + Math.sin(angle) * r),
  };
}

async function GraphContent() {
  await ensureInitialDataSeeded();
  const db = getDb();

  const [vaults, posts, journeys, watchlist] = await Promise.all([
    db.select().from(interestVaults).orderBy(asc(interestVaults.sortOrder)).limit(12),
    db.select().from(notesPosts).orderBy(desc(notesPosts.createdAt)).limit(8),
    db.select().from(journeyEntries).orderBy(desc(journeyEntries.occurredAt)).limit(6),
    db.select().from(watchlistItems).orderBy(desc(watchlistItems.createdAt)).limit(6),
  ]);

  const nodes = [
    ...vaults.map((v, i) => {
      const p = polar(400, 250, 125, i, vaults.length);
      return {
        id: v.id,
        label: v.name,
        kind: "vault" as const,
        href: `/vaults/${v.slug}`,
        category: v.category,
        x: p.x,
        y: p.y,
      };
    }),
    ...posts.map((post, i) => {
      const p = polar(400, 250, 200, i, posts.length);
      return {
        id: post.id,
        label: post.title || post.postType,
        kind: "post" as const,
        href: "/studio",
        category: post.postType,
        x: p.x,
        y: p.y,
      };
    }),
    ...journeys.map((j, i) => {
      const p = polar(400, 250, 225, i + 0.5, journeys.length);
      return {
        id: j.id,
        label: j.title,
        kind: "journey" as const,
        href: "/journey",
        category: j.chapter,
        x: p.x,
        y: p.y,
      };
    }),
    ...watchlist.map((w, i) => {
      const p = polar(400, 250, 170, i + 0.3, watchlist.length);
      return {
        id: w.id,
        label: w.title,
        kind: "watchlist" as const,
        href: "/watchlist",
        category: w.domain,
        x: p.x,
        y: p.y,
      };
    }),
  ];

  const edges: Array<{ from: string; to: string }> = [];
  for (const post of posts) {
    if (post.linkedVaultId) {
      edges.push({ from: post.id, to: post.linkedVaultId });
    }
  }
  for (const w of watchlist) {
    const matchVault = vaults.find((v) => v.category === w.domain);
    if (matchVault) {
      edges.push({ from: w.id, to: matchVault.id });
    }
  }

  return <KnowledgeGraphClient nodes={nodes} edges={edges} />;
}

export default function GraphPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <GraphContent />
    </Suspense>
  );
}
