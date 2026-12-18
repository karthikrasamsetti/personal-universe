import { cacheLife, cacheTag } from "next/cache";
import { asc, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import {
  countdownEvents,
  dailyBriefings,
  dailyHabits,
  expenseLogs,
  habitLogs,
  healthLogs,
  interestVaults,
  journeyEntries,
  knowledgeVectors,
  localSpots,
  newsItems,
  notesPosts,
  techArticles,
  jobListings,
  timelineEvents,
  userPreferences,
  watchlistItems,
} from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { getLiveCityWeather } from "@/lib/weather";
import { CACHE_TAGS } from "@/lib/cache-tags";
import { fetchGithubShowcase, mergePortfolioProfile } from "@/lib/portfolio";

function toIsoDate(value: Date | string): string {
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10);
}

export async function getCachedPreferences() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.preferences);

  await ensureInitialDataSeeded();
  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  return prefs ?? null;
}

export async function getCachedSettingsPayload() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.preferences);

  const prefs = await getCachedPreferences();
  const todayKey = new Date().toISOString().slice(0, 10);
  const requestsToday =
    prefs && prefs.aiQuotaDate === todayKey ? prefs.aiRequestsToday : 0;

  return prefs
    ? {
        ...prefs,
        aiRequestsToday: requestsToday,
      }
    : {
        displayName: "Karthik",
        defaultCity: "Kakinada",
        defaultRegion: "Andhra Pradesh",
        preferredModel: "google/gemini-3.5-flash",
        fastModel: "google/gemini-3.5-flash-lite",
        themeMode: "obsidian",
        aiEnabled: true,
        aiDailyLimit: 40,
        aiRequestsToday: 0,
        targetWeightKg: "72",
        monthlyBudget: 25000,
        webhookSecret: "",
      };
}

export async function getCachedWeather(city: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.weather);

  return getLiveCityWeather(city);
}

export async function getCachedPulseData() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.pulse,
    CACHE_TAGS.vaults,
    CACHE_TAGS.posts,
    CACHE_TAGS.journey,
    CACHE_TAGS.watchlist
  );

  await ensureInitialDataSeeded();
  const db = getDb();

  const [
    news,
    briefings,
    vaults,
    allJourney,
    allPosts,
    habits,
    logs,
    watchlist,
    countdowns,
    recentHealth,
    recentExpenses,
  ] = await Promise.all([
    db.select().from(newsItems).orderBy(desc(newsItems.publishedAt)).limit(45),
    db
      .select()
      .from(dailyBriefings)
      .orderBy(desc(dailyBriefings.createdAt))
      .limit(1),
    db
      .select({
        id: interestVaults.id,
        slug: interestVaults.slug,
        name: interestVaults.name,
        category: interestVaults.category,
        imageUrl: interestVaults.imageUrl,
        coverUrl: interestVaults.coverUrl,
      })
      .from(interestVaults)
      .where(eq(interestVaults.isArchived, false))
      .orderBy(asc(interestVaults.sortOrder)),
    db.select({ occurredAt: journeyEntries.occurredAt }).from(journeyEntries),
    db.select({ createdAt: notesPosts.createdAt }).from(notesPosts),
    db
      .select()
      .from(dailyHabits)
      .where(eq(dailyHabits.isActive, true))
      .orderBy(asc(dailyHabits.sortOrder)),
    db.select().from(habitLogs).orderBy(desc(habitLogs.logDate)).limit(150),
    db.select().from(watchlistItems).orderBy(desc(watchlistItems.createdAt)).limit(6),
    db.select().from(countdownEvents).orderBy(asc(countdownEvents.targetDate)),
    db
      .select()
      .from(healthLogs)
      .orderBy(desc(healthLogs.logDate), desc(healthLogs.createdAt))
      .limit(30),
    db
      .select()
      .from(expenseLogs)
      .orderBy(desc(expenseLogs.logDate), desc(expenseLogs.createdAt))
      .limit(40),
  ]);

  const dateCounts = new Map<string, number>();
  for (const l of logs) {
    if (l.completed) {
      dateCounts.set(l.logDate, (dateCounts.get(l.logDate) ?? 0) + 1);
    }
  }
  for (const p of allPosts) {
    const key = toIsoDate(p.createdAt);
    dateCounts.set(key, (dateCounts.get(key) ?? 0) + 1);
  }
  for (const j of allJourney) {
    const key = toIsoDate(j.occurredAt);
    dateCounts.set(key, (dateCounts.get(key) ?? 0) + 1);
  }

  return {
    news,
    briefing: briefings[0] ?? null,
    vaults,
    journeyCount: allJourney.length,
    postsCount: allPosts.length,
    habits,
    logs,
    watchlist,
    countdowns,
    recentHealth,
    recentExpenses,
    activeDates: Array.from(dateCounts.entries()).map(([date, count]) => ({
      date,
      count,
    })),
  };
}

export async function getCachedVaultsAndTimelines() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.vaults);

  await ensureInitialDataSeeded();
  const db = getDb();

  const [vaults, events] = await Promise.all([
    db
      .select()
      .from(interestVaults)
      .orderBy(asc(interestVaults.sortOrder), asc(interestVaults.name)),
    db
      .select()
      .from(timelineEvents)
      .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id)),
  ]);

  const byVault = new Map<string, typeof events>();
  for (const ev of events) {
    const arr = byVault.get(ev.vaultId) ?? [];
    arr.push(ev);
    byVault.set(ev.vaultId, arr);
  }

  return vaults.map((v) => ({
    ...v,
    timeline: byVault.get(v.id) ?? [],
  }));
}

export async function getCachedVaultDetail(slug: string) {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.vaults, CACHE_TAGS.pulse);

  await ensureInitialDataSeeded();
  const db = getDb();

  const [vault] = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.slug, slug))
    .limit(1);

  if (!vault) return null;

  const [timeline, news, spots] = await Promise.all([
    db
      .select()
      .from(timelineEvents)
      .where(eq(timelineEvents.vaultId, vault.id))
      .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id)),
    db
      .select()
      .from(newsItems)
      .where(eq(newsItems.vaultId, vault.id))
      .orderBy(desc(newsItems.publishedAt))
      .limit(12),
    vault.category === "local"
      ? db.select().from(localSpots).orderBy(desc(localSpots.createdAt))
      : Promise.resolve([]),
  ]);

  return { vault, timeline, news, spots };
}

export async function getCachedJobs() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.jobs);

  const db = getDb();
  return db
    .select()
    .from(jobListings)
    .orderBy(desc(jobListings.publishedAt))
    .limit(80);
}

export async function getCachedTechArticles() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.tech);

  const db = getDb();
  return db
    .select()
    .from(techArticles)
    .orderBy(desc(techArticles.publishedAt))
    .limit(60);
}

export async function getCachedStudioData() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.posts, CACHE_TAGS.vaults);

  await ensureInitialDataSeeded();
  const db = getDb();

  const [posts, vaults] = await Promise.all([
    db
      .select()
      .from(notesPosts)
      .orderBy(desc(notesPosts.isPinned), desc(notesPosts.createdAt)),
    db
      .select({ id: interestVaults.id, name: interestVaults.name })
      .from(interestVaults)
      .orderBy(asc(interestVaults.sortOrder)),
  ]);

  return { posts, vaults };
}

export async function getCachedJourneyEntries() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.journey);

  await ensureInitialDataSeeded();
  const db = getDb();
  return db
    .select()
    .from(journeyEntries)
    .orderBy(desc(journeyEntries.occurredAt), desc(journeyEntries.createdAt));
}

export async function getCachedWatchlistItems() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.watchlist);

  await ensureInitialDataSeeded();
  const db = getDb();
  return db
    .select()
    .from(watchlistItems)
    .orderBy(desc(watchlistItems.createdAt));
}

function polar(cx: number, cy: number, r: number, index: number, total: number) {
  const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2;
  return {
    x: Math.round(cx + Math.cos(angle) * r),
    y: Math.round(cy + Math.sin(angle) * r),
  };
}

export async function getCachedGraphData() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.graph,
    CACHE_TAGS.vaults,
    CACHE_TAGS.posts,
    CACHE_TAGS.journey,
    CACHE_TAGS.watchlist
  );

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

  return { nodes, edges };
}

export async function getCachedAiLabStats() {
  "use cache";
  cacheLife("minutes");
  cacheTag(
    CACHE_TAGS.vaults,
    CACHE_TAGS.posts,
    CACHE_TAGS.journey,
    CACHE_TAGS.preferences
  );

  await ensureInitialDataSeeded();
  const db = getDb();

  const [[vecCount], [vCount], [jCount], [pCount], prefs] = await Promise.all([
    db.select({ total: count() }).from(knowledgeVectors),
    db.select({ total: count() }).from(interestVaults),
    db.select({ total: count() }).from(journeyEntries),
    db.select({ total: count() }).from(notesPosts),
    getCachedPreferences(),
  ]);

  return {
    preferredModel: prefs?.preferredModel ?? undefined,
    vectorCount: Number(vecCount?.total ?? 0),
    vaultCount: Number(vCount?.total ?? 0),
    journeyCount: Number(jCount?.total ?? 0),
    postCount: Number(pCount?.total ?? 0),
  };
}

export async function getCachedPortfolioShowcase() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.journey, CACHE_TAGS.preferences);

  const [prefs, entries] = await Promise.all([
    getCachedPreferences(),
    getCachedJourneyEntries(),
  ]);

  const portfolio = mergePortfolioProfile(prefs?.portfolioProfile);
  const github = await fetchGithubShowcase(portfolio.githubUsername);

  return {
    displayName: prefs?.displayName ?? "Karthik",
    portfolio,
    github,
    entries,
  };
}

export async function getCachedQuickData() {
  "use cache";
  cacheLife("minutes");
  cacheTag(CACHE_TAGS.pulse, CACHE_TAGS.preferences, CACHE_TAGS.posts);

  const db = getDb();
  const [prefs, expenses] = await Promise.all([
    getCachedPreferences(),
    db
      .select()
      .from(expenseLogs)
      .orderBy(desc(expenseLogs.logDate), desc(expenseLogs.createdAt))
      .limit(50),
  ]);

  return {
    monthlyBudget: prefs?.monthlyBudget ?? 25000,
    targetWeightKg: prefs?.targetWeightKg ?? "72",
    themeMode: prefs?.themeMode ?? "obsidian",
    categoryBudgets: prefs?.categoryBudgets ?? {},
    recurringBills: prefs?.recurringBills ?? [],
    expenses,
  };
}
