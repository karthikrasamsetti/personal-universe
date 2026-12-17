import { NextResponse } from "next/server";
import { desc, ilike, or } from "drizzle-orm";
import { getDb } from "@/db";
import {
  interestVaults,
  jobListings,
  journeyEntries,
  newsItems,
  notesPosts,
  watchlistItems,
} from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";

export async function GET(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const db = getDb();

  if (!q) {
    const [vaults, posts, journeys, jobs] = await Promise.all([
      db.select().from(interestVaults).limit(6),
      db.select().from(notesPosts).orderBy(desc(notesPosts.createdAt)).limit(4),
      db.select().from(journeyEntries).orderBy(desc(journeyEntries.occurredAt)).limit(4),
      db.select().from(jobListings).orderBy(desc(jobListings.publishedAt)).limit(4),
    ]);
    return NextResponse.json({ vaults, posts, journeys, jobs, news: [], watchlist: [] });
  }

  const pattern = `%${q}%`;
  const [vaults, posts, journeys, news, watchlist, jobs] = await Promise.all([
    db
      .select()
      .from(interestVaults)
      .where(
        or(
          ilike(interestVaults.name, pattern),
          ilike(interestVaults.tagline, pattern),
          ilike(interestVaults.category, pattern)
        )
      )
      .limit(6),
    db
      .select()
      .from(notesPosts)
      .where(or(ilike(notesPosts.title, pattern), ilike(notesPosts.content, pattern)))
      .limit(5),
    db
      .select()
      .from(journeyEntries)
      .where(
        or(ilike(journeyEntries.title, pattern), ilike(journeyEntries.summary, pattern))
      )
      .limit(5),
    db
      .select()
      .from(newsItems)
      .where(ilike(newsItems.title, pattern))
      .orderBy(desc(newsItems.publishedAt))
      .limit(5),
    db
      .select()
      .from(watchlistItems)
      .where(ilike(watchlistItems.title, pattern))
      .limit(5),
    db
      .select()
      .from(jobListings)
      .where(or(ilike(jobListings.title, pattern), ilike(jobListings.company, pattern)))
      .limit(5),
  ]);

  return NextResponse.json({ vaults, posts, journeys, news, watchlist, jobs });
}
