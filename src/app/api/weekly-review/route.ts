import { NextResponse } from "next/server";
import { desc, gte } from "drizzle-orm";
import { generateText } from "ai";
import { getDb } from "@/db";
import {
  dailyHabits,
  habitLogs,
  jobListings,
  journeyEntries,
  notesPosts,
  techArticles,
} from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { FAST_MODEL, consumeAiQuota, resolveLanguageModel, upsertKnowledgeVector } from "@/lib/ai";

export async function POST(req: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as {
    saveAsPost?: boolean;
  };

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);
  const sinceDateStr = sevenDaysAgo.toISOString().slice(0, 10);
  const todayStr = now.toISOString().slice(0, 10);

  const db = getDb();
  const [habits, logs7d, posts7d, journeysRecent, jobsRecent, bookmarkedTech] =
    await Promise.all([
      db.select().from(dailyHabits),
      db
        .select()
        .from(habitLogs)
        .where(gte(habitLogs.logDate, sinceDateStr)),
      db
        .select()
        .from(notesPosts)
        .where(gte(notesPosts.createdAt, sevenDaysAgo))
        .orderBy(desc(notesPosts.createdAt)),
      db
        .select()
        .from(journeyEntries)
        .orderBy(desc(journeyEntries.occurredAt))
        .limit(6),
      db.select().from(jobListings).orderBy(desc(jobListings.fetchedAt)).limit(40),
      db
        .select()
        .from(techArticles)
        .orderBy(desc(techArticles.isBookmarked), desc(techArticles.publishedAt))
        .limit(5),
    ]);

  const completedLogs = logs7d.filter((l) => l.completed);
  const habitMap = new Map(habits.map((h) => [h.id, h.title]));
  const habitBreakdown = new Map<string, number>();
  for (const l of completedLogs) {
    const label = habitMap.get(l.habitId) ?? l.habitId;
    habitBreakdown.set(label, (habitBreakdown.get(label) ?? 0) + 1);
  }

  const postTypes = posts7d.reduce<Record<string, number>>((acc, p) => {
    acc[p.postType] = (acc[p.postType] ?? 0) + 1;
    return acc;
  }, {});

  const savedOrAppliedJobs = jobsRecent.filter((j) =>
    ["saved", "applied", "interview"].includes(j.status)
  );

  const recentJourneys7d = journeysRecent.filter(
    (j) => new Date(j.createdAt).getTime() >= sevenDaysAgo.getTime()
  );

  const stats = {
    window: `${sinceDateStr} → ${todayStr}`,
    habitsCompleted: completedLogs.length,
    activeHabitsCount: habits.filter((h) => h.isActive).length,
    postsCreated: posts7d.length,
    journeysLogged: recentJourneys7d.length,
    jobsTracked: savedOrAppliedJobs.length,
  };

  const headline = `Weekly Reflection · ${sinceDateStr} to ${todayStr}`;

  const topHabitsList = [...habitBreakdown.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, count]) => `${name} (${count}d)`);

  const deterministicSummary = [
    `## ${headline}`,
    "",
    `- **Daily Habits:** ${stats.habitsCompleted} check-ins logged across ${stats.activeHabitsCount} active habits${topHabitsList.length ? ` — strongest: ${topHabitsList.join(", ")}` : ""}.`,
    `- **Studio Output:** ${stats.postsCreated} notes/teachings captured${Object.keys(postTypes).length ? ` (${Object.entries(postTypes).map(([k, v]) => `${v} ${k}`).join(", ")})` : ""}.`,
    `- **Journey Progress:** ${stats.journeysLogged} new milestone(s) added this week (${journeysRecent[0]?.title ? `latest: "${journeysRecent[0].title}"` : "keep shipping"} ).`,
    `- **Career & Tech Radar:** ${stats.jobsTracked} saved/applied roles tracked; ${bookmarkedTech.filter((t) => t.isBookmarked).length} bookmarked AI/tech reads.`,
    "",
    "### Key Highlights",
    ...(posts7d.slice(0, 4).map((p) => `- **${p.title || p.postType}:** ${p.content.slice(0, 120)}${p.content.length > 120 ? "…" : ""}`)),
    ...(posts7d.length === 0
      ? ["- Quiet studio week — open Studio or use Quick Voice Capture to log a 2-minute learning takeaway."]
      : []),
    "",
    "### Next Week Focus",
    "- Pick 1 teaching topic in Studio and rehearse its slide deck once.",
    "- Maintain your 7-day habit streak and review top AI/software roles in Jobs Radar.",
  ].join("\n");

  let summaryMarkdown = deterministicSummary;
  let mode: "ai-synthesized" | "local-synthesis" = "local-synthesis";

  try {
    const quota = await consumeAiQuota();
    if (quota.allowed) {
      const { text } = await generateText({
      model: resolveLanguageModel(FAST_MODEL),
      prompt: `Write a crisp, encouraging personal weekly review in markdown for Karthik based ONLY on these real 7-day stats and logs:
Stats: ${JSON.stringify(stats)}
Top habits: ${topHabitsList.join(", ") || "None logged yet"}
Posts this week: ${posts7d.slice(0, 5).map((p) => `${p.postType}: ${p.title || p.content.slice(0, 80)}`).join(" | ") || "None"}
Latest journey milestones: ${journeysRecent.slice(0, 3).map((j) => `${j.dateLabel} - ${j.title}`).join(" | ")}
Keep it structured with bullet points and 2 concrete next-week actions.`,
    });
      if (text.trim().length > 40) {
        summaryMarkdown = text.trim();
        mode = "ai-synthesized";
      }
    }
  } catch {
    // AI Gateway optional; deterministic synthesis already built
  }

  let savedPostId: string | null = null;
  if (body.saveAsPost) {
    const id = `post-weekly-${todayStr}-${Date.now().toString(36)}`;
    const [created] = await db
      .insert(notesPosts)
      .values({
        id,
        title: headline,
        content: summaryMarkdown,
        postType: "reflection",
        tags: ["weekly-review", "reflection", "habits"],
      })
      .returning();

    savedPostId = created.id;

    await upsertKnowledgeVector({
      sourceType: "post",
      sourceId: created.id,
      title: created.title,
      content: created.content,
      metadata: { postType: "reflection", weekly: true },
    });
  }

  return NextResponse.json({
    headline,
    stats,
    summaryMarkdown,
    mode,
    savedPostId,
  });
}
