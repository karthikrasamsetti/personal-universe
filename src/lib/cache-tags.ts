import { revalidateTag } from "next/cache";

export const CACHE_TAGS = {
  preferences: "preferences",
  weather: "weather",
  pulse: "pulse",
  vaults: "vaults",
  jobs: "jobs",
  tech: "tech",
  posts: "posts",
  journey: "journey",
  watchlist: "watchlist",
  graph: "graph",
} as const;

export type CacheTagKey = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS];

export const ALL_CACHE_TAGS: CacheTagKey[] = Object.values(CACHE_TAGS);

/**
 * Invalidate one or more Next.js 16 cache tags immediately so subsequent
 * navigation or router.refresh() reflects fresh database state.
 */
export function invalidateCacheTags(...tags: CacheTagKey[]) {
  const unique = new Set(tags);
  for (const tag of unique) {
    try {
      revalidateTag(tag, { expire: 0 });
    } catch {
      // Safe no-op outside Next.js server request context (e.g. standalone scripts)
    }
  }
}
