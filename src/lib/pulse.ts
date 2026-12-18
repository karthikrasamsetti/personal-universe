import { desc, eq } from "drizzle-orm";
import { generateText, Output } from "ai";
import { z } from "zod";
import { getDb } from "@/db";
import { dailyBriefings, newsItems, userPreferences } from "@/db/schema";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { refreshNewsForAllVaults } from "@/lib/rss";
import { refreshLatestJobs } from "@/lib/jobs";
import { refreshTechNews } from "@/lib/tech-news";
import { sendPushNotificationToAll } from "@/lib/web-push";
import { pruneOldFeedRows } from "@/lib/retention";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";
import {
  FAST_MODEL,
  consumeAiQuota,
  getAiSetupHint,
  resolveLanguageModel,
} from "@/lib/ai";

const BriefingSchema = z.object({
  headline: z.string(),
  summaryMarkdown: z.string(),
  highlights: z
    .array(
      z.object({
        category: z.string(),
        title: z.string(),
        takeaway: z.string(),
      })
    )
    .max(6),
  teachingPrompt: z.string(),
  improvementNudge: z.string(),
});

export async function runDailyPulseRefresh(overrideLocation?: string) {
  await ensureInitialDataSeeded();
  const db = getDb();

  let location = overrideLocation?.trim() || "Kakinada, Andhra Pradesh";
  if (!overrideLocation) {
    const [prefs] = await db
      .select()
      .from(userPreferences)
      .where(eq(userPreferences.id, "owner"))
      .limit(1);
    if (prefs) {
      location = `${prefs.defaultCity}, ${prefs.defaultRegion}`;
    }
  }

  // Twice-daily sync: fetch Vault News RSS, Tech Jobs, AND AI/Tech News in parallel (no AI required!)
  const [{ insertedCount }, jobsResult, techResult] = await Promise.all([
    refreshNewsForAllVaults(location),
    refreshLatestJobs(),
    refreshTechNews(),
  ]);

  // Automatically keep Neon Free Postgres lean by removing stale transient feeds (>10d RSS, >14d unsaved jobs/tech)
  const retention = await pruneOldFeedRows(10, 14).catch((err) => {
    console.warn("[Retention] Auto-prune skipped:", err);
    return { prunedNews: 0, prunedTech: 0, prunedJobs: 0 };
  });

  const recentNews = await db
    .select()
    .from(newsItems)
    .orderBy(desc(newsItems.publishedAt))
    .limit(24);

  const todayKey = new Date().toISOString().slice(0, 10);
  let aiWarning: string | null = null;
  let briefingRecord = null;

  if (recentNews.length > 0) {
    try {
      const quota = await consumeAiQuota();
      if (!quota.allowed) {
        throw new Error(quota.reason ?? "AI quota paused");
      }
      const newsDigestInput = recentNews
        .map(
          (n, idx) =>
            `${idx + 1}. [${n.category.toUpperCase()}] ${n.title} (${n.source})`
        )
        .join("\n");

      const { output } = await generateText({
        model: resolveLanguageModel(FAST_MODEL),
        output: Output.object({ schema: BriefingSchema }),
        prompt: `You are creating a crisp, energizing Daily Pulse briefing for Karthik (based around ${location}).
His profile & core interests: QA Automation & Performance Engineer (4+ yrs — Playwright, Selenium, JMeter, k6) using AI in QA; Cricket (Rohit Sharma, Sachin Tendulkar, Team India, Mumbai Indians), Kabaddi (Team India, PKL), Football (FC Barcelona, Lionel Messi), Tollywood (Pawan Kalyan), Politics (Janasena Party), QA/Software Teaching, Jobs (${jobsResult.insertedCount} new QA/Performance/AI roles synced), and Local news (${location}).

Latest fetched headlines:
${newsDigestInput}

Produce:
- A catchy morning/evening headline
- A 2-paragraph summaryMarkdown synthesizing the biggest threads across sports, cinema/politics, and local/tech/jobs
- Up to 5 crisp category highlights
- 1 software teachingPrompt ("what to teach or explain today")
- 1 personal improvementNudge ("small practical way to improve today").`,
      });

      const [saved] = await db
        .insert(dailyBriefings)
        .values({
          id: `brief-${todayKey}`,
          briefingDate: todayKey,
          location,
          headline: output.headline,
          summaryMarkdown: output.summaryMarkdown,
          highlights: output.highlights,
          teachingPrompt: output.teachingPrompt,
          improvementNudge: output.improvementNudge,
        })
        .onConflictDoUpdate({
          target: dailyBriefings.briefingDate,
          set: {
            location,
            headline: output.headline,
            summaryMarkdown: output.summaryMarkdown,
            highlights: output.highlights,
            teachingPrompt: output.teachingPrompt,
            improvementNudge: output.improvementNudge,
          },
        })
        .returning();

      briefingRecord = saved;
    } catch (err) {
      aiWarning = getAiSetupHint(err) ?? null;
      // Deterministic non-AI digest so twice-daily sync works completely without AI!
      const top = recentNews.slice(0, 6);
      const [saved] = await db
        .insert(dailyBriefings)
        .values({
          id: `brief-${todayKey}`,
          briefingDate: todayKey,
          location,
          headline: `Daily Pulse · ${recentNews.length} Stories & ${jobsResult.totalCount} Tech Jobs Synced`,
          summaryMarkdown: `Synced ${insertedCount} new RSS headlines across Cricket, Kabaddi, Football, Tollywood, Janasena, and ${location}, plus ${jobsResult.insertedCount} new software & AI job listings.`,
          highlights: top.map((n) => ({
            category: n.category,
            title: n.title,
            takeaway: `Source: ${n.source}`,
          })),
          teachingPrompt:
            "Pick one concept from your recent code or architecture work and write a 5-minute lesson outline in Studio.",
          improvementNudge:
            "Review 2 saved tech jobs and check off your Daily Rituals before evening.",
        })
        .onConflictDoUpdate({
          target: dailyBriefings.briefingDate,
          set: {
            location,
            headline: `Daily Pulse · ${recentNews.length} Stories & ${jobsResult.totalCount} Tech Jobs Synced`,
            summaryMarkdown: `Synced ${insertedCount} new RSS headlines across Cricket, Kabaddi, Football, Tollywood, Janasena, and ${location}, plus ${jobsResult.insertedCount} new software & AI job listings.`,
            highlights: top.map((n) => ({
              category: n.category,
              title: n.title,
              takeaway: `Source: ${n.source}`,
            })),
          },
        })
        .returning();
      briefingRecord = saved;
    }
  }

  try {
    if (insertedCount > 0 || jobsResult.insertedCount > 0 || techResult.insertedCount > 0) {
      await sendPushNotificationToAll({
        title: `Daily Pulse · ${insertedCount} News · ${jobsResult.insertedCount} QA Jobs`,
        body: `Synced ${techResult.insertedCount} AI/Tech updates & local ${location} stories. Tap to open Pulse or Voice Capture.`,
        url: "/pulse",
      });
    }
  } catch (err) {
    console.warn("[WebPush] Broadcast skipped:", err);
  }

  invalidateCacheTags(
    CACHE_TAGS.pulse,
    CACHE_TAGS.jobs,
    CACHE_TAGS.tech,
    CACHE_TAGS.weather
  );

  return {
    insertedCount,
    jobsInserted: jobsResult.insertedCount,
    techInserted: techResult.insertedCount,
    prunedCount:
      retention.prunedNews + retention.prunedTech + retention.prunedJobs,
    news: recentNews,
    briefing: briefingRecord,
    aiWarning,
  };
}
