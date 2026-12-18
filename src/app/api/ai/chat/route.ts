import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  isStepCount,
  streamText,
  tool,
  toUIMessageStream,
  type UIMessage,
} from "ai";
import { desc, eq, ilike, or } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  interestVaults,
  jobListings,
  journeyEntries,
  notesPosts,
  techArticles,
  timelineEvents,
} from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import {
  DEFAULT_CHAT_MODEL,
  consumeAiQuota,
  getAiSetupHint,
  resolveLanguageModel,
  searchKnowledgeBase,
  upsertKnowledgeVector,
} from "@/lib/ai";
import { fetchGoogleNewsRss } from "@/lib/rss";
import { slugify } from "@/lib/utils";

export const maxDuration = 60;

function extractLastUserText(messages: UIMessage[]): string {
  const last = [...messages].reverse().find((m) => m.role === "user");
  if (!last) return "";
  return last.parts
    .filter(
      (p): p is { type: "text"; text: string } =>
        p.type === "text" && typeof p.text === "string"
    )
    .map((p) => p.text)
    .join(" ")
    .trim();
}

async function buildLocalSecondBrainReply(
  query: string,
  gatewayNotice: string | null
): Promise<string> {
  const q = query.trim() || "Personal Universe";
  const lower = q.toLowerCase();
  const db = getDb();

  const [rag, recentJobs, recentTech] = await Promise.all([
    searchKnowledgeBase(q, 8),
    /job|career|hiring|work|remote|software/.test(lower)
      ? db
          .select()
          .from(jobListings)
          .orderBy(desc(jobListings.publishedAt))
          .limit(5)
      : Promise.resolve([]),
    /tech|ai|agent|rag|next|hn|hacker/.test(lower)
      ? db
          .select()
          .from(techArticles)
          .orderBy(desc(techArticles.publishedAt))
          .limit(5)
      : Promise.resolve([]),
  ]);

  let liveNews: Awaited<ReturnType<typeof fetchGoogleNewsRss>> = [];
  if (/news|latest|live|update|kakinada|andhra|barcelona|kabaddi|pawan|janasena|rohit|cricket/.test(lower)) {
    const cleanTopic = q
      .replace(/fetch live news on|search my second brain for|latest news|what i have on/gi, "")
      .trim();
    liveNews = await fetchGoogleNewsRss(cleanTopic || "Kakinada Andhra Pradesh", 5);
  }

  const lines: string[] = [];
  lines.push(`### Second Brain Lookup (Local SQL + Live RSS Mode)`);
  lines.push("");

  if (rag.matches.length > 0) {
    lines.push(`**Matched in Your Universe (${rag.matches.length}):**`);
    for (const m of rag.matches) {
      const slug =
        typeof m.metadata?.slug === "string" ? m.metadata.slug : null;
      const routeHint =
        m.sourceType === "vault" && slug
          ? ` ([Open Vault](/vaults/${slug}))`
          : m.sourceType === "timeline" && slug
          ? ` ([Timeline](/vaults/${slug}))`
          : m.sourceType === "journey"
          ? ` ([Journey](/journey))`
          : m.sourceType === "post"
          ? ` ([Studio](/studio))`
          : "";
      lines.push(
        `- **${m.title}** _(${m.sourceType})_${routeHint} — ${m.content.slice(0, 220)}${m.content.length > 220 ? "…" : ""}`
      );
    }
    lines.push("");
  } else {
    lines.push(
      `No exact SQL matches found for **"${q}"**. You can create a dedicated vault in [Vaults](/vaults) or write a note in [Studio](/studio).`
    );
    lines.push("");
  }

  if (liveNews.length > 0) {
    lines.push(`**Live News Updates:**`);
    for (const item of liveNews) {
      lines.push(`- [${item.title}](${item.url}) — _${item.source}_`);
    }
    lines.push("");
  }

  if (recentTech.length > 0) {
    lines.push(`**Recent Tech Radar Picks:**`);
    for (const t of recentTech) {
      lines.push(`- [${t.title}](${t.url}) — _${t.source}_`);
    }
    lines.push("");
  }

  if (recentJobs.length > 0) {
    lines.push(`**Latest Jobs Radar Matches:**`);
    for (const j of recentJobs) {
      lines.push(`- [${j.title} @ ${j.company}](${j.url}) — ${j.location}`);
    }
    lines.push("");
  }

  lines.push(
    `> **Note:** ${
      gatewayNotice ??
      "AI Gateway LLM synthesis is currently paused, so this response ran directly against your Neon Postgres Second Brain and live RSS feeds."
    }`
  );

  return lines.join("\n");
}

export async function POST(req: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const body = await req.json();
    const messages: UIMessage[] = body.messages ?? [];
    const model: string = body.model || DEFAULT_CHAT_MODEL;
    const lastUserText = extractLastUserText(messages);

    const quota = await consumeAiQuota();
    if (!quota.allowed) {
      const stream = createUIMessageStream({
        execute: async ({ writer }) => {
          writer.write({ type: "start" });
          const fallback = await buildLocalSecondBrainReply(
            lastUserText,
            quota.reason ?? "AI budget reached."
          );
          const textId = `quota-${Date.now()}`;
          writer.write({ type: "text-start", id: textId });
          writer.write({ type: "text-delta", id: textId, delta: fallback });
          writer.write({ type: "text-end", id: textId });
          writer.write({ type: "finish" });
        },
      });
      return createUIMessageStreamResponse({ stream });
    }

    const result = streamText({
      model: resolveLanguageModel(model),
      instructions: `You are the Personal Universe AI Co-Pilot for Karthik (default region: Kakinada, Andhra Pradesh).
Career context: Karthik is a QA Automation & Performance Engineer with 4+ years of experience (Playwright, Selenium, Cypress, JMeter, k6, API Testing, CI/CD) who is also actively applying AI in QA (AI-assisted test generation, self-healing locators, LLM & RAG evaluation). He enjoys teaching software/QA/AI clearly.
Core personal interests: Cricket (Rohit Sharma, Sachin Tendulkar, Team India, Mumbai Indians), Kabaddi (Team India, Pro Kabaddi League), Football (FC Barcelona, Lionel Messi), Tollywood (Pawan Kalyan), Politics (Janasena Party), and Kakinada/AP local updates.

You have live tools to:
1. Search his Second Brain (RAG over Interest Vaults, Past & Latest Journey, Notes, and Teaching Studio)
2. Add or update customizable Interest Vaults (Cricket, Kabaddi, Football, Tollywood, Janasena, Tech/QA, Local, or anything new he likes)
3. Log new Journey milestones or Notes / Teaching outlines
4. Fetch live Google News RSS updates for any topic, player, team, movie, QA/AI topic, or Kakinada/Andhra local updates.

Always use tools when the user asks about their stored notes/journey/vaults, wants to add/update a profile, wants live news, or wants to save a learning/teaching outline. Keep responses crisp, structured, and helpful.`,
      messages: await convertToModelMessages(messages),
      stopWhen: isStepCount(6),
      tools: {
        searchSecondBrain: tool({
          description:
            "Search the user's personal knowledge base (RAG pgvector + keyword SQL) across Interest Vaults, Journey entries, and Notes/Teaching posts.",
          inputSchema: z.object({
            query: z.string().describe("Search query or question"),
          }),
          execute: async ({ query }) => {
            const db = getDb();
            const rag = await searchKnowledgeBase(query, 5);
            const pattern = `%${query.trim().split(/\s+/)[0] ?? query}%`;

            const [vaultMatches, journeyMatches, postMatches] = await Promise.all([
              db
                .select()
                .from(interestVaults)
                .where(
                  or(
                    ilike(interestVaults.name, pattern),
                    ilike(interestVaults.summary, pattern),
                    ilike(interestVaults.nivritiNotes, pattern)
                  )
                )
                .limit(4),
              db
                .select()
                .from(journeyEntries)
                .where(
                  or(
                    ilike(journeyEntries.title, pattern),
                    ilike(journeyEntries.summary, pattern)
                  )
                )
                .limit(4),
              db
                .select()
                .from(notesPosts)
                .where(
                  or(
                    ilike(notesPosts.title, pattern),
                    ilike(notesPosts.content, pattern)
                  )
                )
                .limit(4),
            ]);

            return {
              ragMode: rag.mode,
              vectorMatches: rag.matches.map((m) => ({
                sourceType: m.sourceType,
                title: m.title,
                snippet: m.content.slice(0, 260),
                similarity: Number(m.similarity.toFixed(3)),
              })),
              vaults: vaultMatches.map((v) => ({
                id: v.id,
                slug: v.slug,
                name: v.name,
                category: v.category,
                nivritiStatus: v.nivritiStatus,
                summary: v.summary,
              })),
              journey: journeyMatches.map((j) => ({
                id: j.id,
                title: j.title,
                chapter: j.chapter,
                dateLabel: j.dateLabel,
                summary: j.summary,
              })),
              posts: postMatches.map((p) => ({
                id: p.id,
                title: p.title,
                postType: p.postType,
                content: p.content.slice(0, 240),
              })),
            };
          },
        }),

        saveInterestVault: tool({
          description:
            "Create or update a customizable Interest Vault profile (player, team, movie, actor, party, topic, city) with chronological timeline and Nivriti status.",
          inputSchema: z.object({
            name: z.string(),
            category: z.enum([
              "cricket",
              "kabaddi",
              "football",
              "tollywood",
              "politics",
              "tech",
              "local",
              "custom",
            ]),
            entityType: z.string(),
            tagline: z.string(),
            summary: z.string(),
            nivritiStatus: z.string(),
            nivritiNotes: z.string(),
            newsQuery: z.string(),
            keyStats: z.array(
              z.object({ label: z.string(), value: z.string() })
            ),
            timeline: z.array(
              z.object({
                eraOrYear: z.string(),
                title: z.string(),
                description: z.string(),
                milestoneType: z.string(),
              })
            ),
          }),
          execute: async (input) => {
            const db = getDb();
            const slug = slugify(input.name);
            const id = `vault-${slug}`;

            const [saved] = await db
              .insert(interestVaults)
              .values({
                id,
                slug,
                name: input.name,
                category: input.category,
                entityType: input.entityType,
                tagline: input.tagline,
                summary: input.summary,
                imageUrl: "/images/hero-universe.jpg",
                coverUrl: "/images/hero-universe.jpg",
                nivritiStatus: input.nivritiStatus,
                nivritiNotes: input.nivritiNotes,
                newsQuery: input.newsQuery,
                metadata: { keyStats: input.keyStats, tags: [input.category] },
                isPinned: true,
                isArchived: false,
                sortOrder: 30,
              })
              .onConflictDoUpdate({
                target: interestVaults.slug,
                set: {
                  name: input.name,
                  tagline: input.tagline,
                  summary: input.summary,
                  nivritiStatus: input.nivritiStatus,
                  nivritiNotes: input.nivritiNotes,
                  newsQuery: input.newsQuery,
                  metadata: { keyStats: input.keyStats, tags: [input.category] },
                  isArchived: false,
                  updatedAt: new Date(),
                },
              })
              .returning();

            await db
              .delete(timelineEvents)
              .where(eq(timelineEvents.vaultId, saved.id));

            for (let i = 0; i < input.timeline.length; i++) {
              await db.insert(timelineEvents).values({
                vaultId: saved.id,
                eraOrYear: input.timeline[i].eraOrYear,
                title: input.timeline[i].title,
                description: input.timeline[i].description,
                milestoneType: input.timeline[i].milestoneType,
                sortOrder: i + 1,
              });
            }

            await upsertKnowledgeVector({
              sourceType: "vault",
              sourceId: saved.id,
              title: `${saved.name} (${saved.category})`,
              content: `${saved.tagline}\n${saved.summary}\nNivriti: ${saved.nivritiStatus} - ${saved.nivritiNotes}`,
              metadata: { category: saved.category, slug: saved.slug },
            });

            return {
              saved: true,
              vault: {
                id: saved.id,
                slug: saved.slug,
                name: saved.name,
                category: saved.category,
                tagline: saved.tagline,
                nivritiStatus: saved.nivritiStatus,
                timelineCount: input.timeline.length,
              },
            };
          },
        }),

        fetchLiveNews: tool({
          description:
            "Fetch fresh live news headlines via Google News RSS for any sports player/team, Tollywood topic, Janasena, tech topic, or Kakinada/Andhra Pradesh.",
          inputSchema: z.object({
            query: z.string().describe("News search query"),
          }),
          execute: async ({ query }) => {
            const items = await fetchGoogleNewsRss(query, 6);
            return {
              query,
              count: items.length,
              articles: items.map((a) => ({
                title: a.title,
                source: a.source,
                url: a.url,
                publishedAt: a.publishedAt.toISOString(),
              })),
            };
          },
        }),

        savePostOrNote: tool({
          description:
            "Save a personal note, learning, teaching draft, or self-improvement entry directly to the Notes & Teaching Studio.",
          inputSchema: z.object({
            title: z.string(),
            content: z.string(),
            postType: z.enum([
              "note",
              "learning",
              "teaching",
              "improvement",
              "reaction",
            ]),
            tags: z.array(z.string()),
          }),
          execute: async (input) => {
            const db = getDb();
            const id = `post-${crypto.randomUUID()}`;
            const [created] = await db
              .insert(notesPosts)
              .values({
                id,
                title: input.title,
                content: input.content,
                postType: input.postType,
                tags: input.tags,
              })
              .returning();

            await upsertKnowledgeVector({
              sourceType: "post",
              sourceId: created.id,
              title: created.title,
              content: created.content,
              metadata: { postType: created.postType, tags: created.tags },
            });

            return {
              saved: true,
              post: {
                id: created.id,
                title: created.title,
                postType: created.postType,
                tags: created.tags,
              },
            };
          },
        }),

        saveJourneyMilestone: tool({
          description:
            "Record a new milestone in the user's Past or Latest Journey timeline.",
          inputSchema: z.object({
            title: z.string(),
            chapter: z.enum(["past", "latest"]),
            category: z.enum([
              "career",
              "tech",
              "life",
              "achievement",
              "learning",
              "travel",
            ]),
            dateLabel: z.string(),
            summary: z.string(),
            highlights: z.array(z.string()),
          }),
          execute: async (input) => {
            const db = getDb();
            const id = `journey-${crypto.randomUUID()}`;
            const [created] = await db
              .insert(journeyEntries)
              .values({
                id,
                title: input.title,
                chapter: input.chapter,
                category: input.category,
                dateLabel: input.dateLabel,
                summary: input.summary,
                highlights: input.highlights,
                tags: [input.category, input.chapter],
              })
              .returning();

            await upsertKnowledgeVector({
              sourceType: "journey",
              sourceId: created.id,
              title: created.title,
              content: `${created.dateLabel}: ${created.summary}`,
              metadata: { chapter: created.chapter },
            });

            return {
              saved: true,
              milestone: {
                id: created.id,
                title: created.title,
                chapter: created.chapter,
                dateLabel: created.dateLabel,
              },
            };
          },
        }),

        reindexKnowledgeBase: tool({
          description:
            "Re-index all Interest Vaults, Journey Milestones, and Notes into pgvector for semantic RAG search.",
          inputSchema: z.object({}),
          execute: async () => {
            const db = getDb();
            const [vaults, journeys, posts] = await Promise.all([
              db.select().from(interestVaults),
              db
                .select()
                .from(journeyEntries)
                .orderBy(desc(journeyEntries.occurredAt)),
              db.select().from(notesPosts).orderBy(desc(notesPosts.createdAt)),
            ]);

            let indexed = 0;
            for (const v of vaults) {
              const ok = await upsertKnowledgeVector({
                sourceType: "vault",
                sourceId: v.id,
                title: `${v.name} (${v.category})`,
                content: `${v.tagline}\n${v.summary}\nNivriti: ${v.nivritiStatus} - ${v.nivritiNotes}`,
                metadata: { slug: v.slug, category: v.category },
              });
              if (ok) indexed++;
            }
            for (const j of journeys) {
              const ok = await upsertKnowledgeVector({
                sourceType: "journey",
                sourceId: j.id,
                title: j.title,
                content: `${j.dateLabel}: ${j.summary}\n${j.details}`,
                metadata: { chapter: j.chapter },
              });
              if (ok) indexed++;
            }
            for (const p of posts) {
              const ok = await upsertKnowledgeVector({
                sourceType: "post",
                sourceId: p.id,
                title: p.title || p.postType,
                content: p.content,
                metadata: { postType: p.postType },
              });
              if (ok) indexed++;
            }

            return { indexed, totalItems: vaults.length + journeys.length + posts.length };
          },
        }),
      },
    });

    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        writer.write({ type: "start" });
        let emittedText = false;

        try {
          const uiStream = toUIMessageStream({
            stream: result.stream,
            sendStart: false,
            sendFinish: false,
          });
          const reader = uiStream.getReader();

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (value.type === "error") {
              if (!emittedText) {
                const hint = getAiSetupHint(value.errorText);
                const fallback = await buildLocalSecondBrainReply(
                  lastUserText,
                  hint
                );
                const textId = `local-${Date.now()}`;
                writer.write({ type: "text-start", id: textId });
                writer.write({ type: "text-delta", id: textId, delta: fallback });
                writer.write({ type: "text-end", id: textId });
                emittedText = true;
              }
              break;
            }
            if (value.type === "text-delta") {
              emittedText = true;
            }
            writer.write(value);
          }
        } catch (streamErr) {
          console.warn("[AI Chat] Stream fallback triggered:", streamErr);
          if (!emittedText) {
            const hint = getAiSetupHint(streamErr);
            const fallback = await buildLocalSecondBrainReply(
              lastUserText,
              hint
            );
            const textId = `local-${Date.now()}`;
            writer.write({ type: "text-start", id: textId });
            writer.write({ type: "text-delta", id: textId, delta: fallback });
            writer.write({ type: "text-end", id: textId });
          }
        }

        writer.write({ type: "finish" });
      },
    });

    return createUIMessageStreamResponse({ stream });
  } catch (err) {
    console.error("[AI Chat] Error:", err);
    const hint = getAiSetupHint(err);
    return new Response(
      JSON.stringify({
        error: hint ?? (err instanceof Error ? err.message : "AI Chat failed"),
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}
