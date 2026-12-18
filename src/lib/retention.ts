import { and, eq, lt } from "drizzle-orm";
import { getDb } from "@/db";
import { jobListings, newsItems, techArticles } from "@/db/schema";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

/**
 * Keeps Neon Postgres free-tier storage lean by pruning old transient RSS items,
 * unbookmarked tech articles, and untouched ("new") stale job listings while
 * preserving all user-saved jobs, bookmarked articles, Vault timelines, and notes.
 */
export async function pruneOldFeedRows(
  newsMaxAgeDays = 10,
  feedMaxAgeDays = 14
) {
  const db = getDb();
  const newsCutoff = new Date(
    Date.now() - newsMaxAgeDays * 24 * 60 * 60 * 1000
  );
  const feedCutoff = new Date(
    Date.now() - feedMaxAgeDays * 24 * 60 * 60 * 1000
  );

  const [deletedNews, deletedTech, deletedJobs] = await Promise.all([
    db
      .delete(newsItems)
      .where(lt(newsItems.fetchedAt, newsCutoff))
      .returning({ id: newsItems.id }),
    db
      .delete(techArticles)
      .where(
        and(
          lt(techArticles.publishedAt, feedCutoff),
          eq(techArticles.isBookmarked, false)
        )
      )
      .returning({ id: techArticles.id }),
    db
      .delete(jobListings)
      .where(
        and(
          lt(jobListings.publishedAt, feedCutoff),
          eq(jobListings.status, "new")
        )
      )
      .returning({ id: jobListings.id }),
  ]);

  invalidateCacheTags(CACHE_TAGS.pulse, CACHE_TAGS.tech, CACHE_TAGS.jobs);

  return {
    prunedNews: deletedNews.length,
    prunedTech: deletedTech.length,
    prunedJobs: deletedJobs.length,
    newsCutoffDate: newsCutoff.toISOString(),
    feedCutoffDate: feedCutoff.toISOString(),
  };
}
