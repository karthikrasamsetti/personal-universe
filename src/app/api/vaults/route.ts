import { NextResponse } from "next/server";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { interestVaults, timelineEvents } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { upsertKnowledgeVector, generateStructuredVaultDraft, getAiSetupHint } from "@/lib/ai";
import { slugify } from "@/lib/utils";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const CreateVaultSchema = z.object({
  aiPrompt: z.string().optional(),
  name: z.string().min(1).optional(),
  category: z.string().default("custom"),
  entityType: z.string().default("topic"),
  tagline: z.string().default(""),
  summary: z.string().default(""),
  imageUrl: z.string().default(""),
  coverUrl: z.string().default(""),
  nivritiStatus: z.string().default("Active"),
  nivritiNotes: z.string().default(""),
  newsQuery: z.string().default(""),
  keyStats: z
    .array(z.object({ label: z.string(), value: z.string() }))
    .default([]),
  tags: z.array(z.string()).default([]),
  timeline: z
    .array(
      z.object({
        eraOrYear: z.string(),
        title: z.string(),
        description: z.string().default(""),
        milestoneType: z.string().default("milestone"),
      })
    )
    .default([]),
});

export async function GET(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureInitialDataSeeded();
  const db = getDb();
  const { searchParams } = new URL(request.url);
  const includeArchived = searchParams.get("archived") === "true";

  const vaults = includeArchived
    ? await db
        .select()
        .from(interestVaults)
        .orderBy(asc(interestVaults.sortOrder), asc(interestVaults.name))
    : await db
        .select()
        .from(interestVaults)
        .where(eq(interestVaults.isArchived, false))
        .orderBy(asc(interestVaults.sortOrder), asc(interestVaults.name));

  const events = await db
    .select()
    .from(timelineEvents)
    .orderBy(asc(timelineEvents.sortOrder), asc(timelineEvents.id));

  const eventsByVault = new Map<string, typeof events>();
  for (const ev of events) {
    const arr = eventsByVault.get(ev.vaultId) ?? [];
    arr.push(ev);
    eventsByVault.set(ev.vaultId, arr);
  }

  return NextResponse.json({
    vaults: vaults.map((v) => ({
      ...v,
      timeline: eventsByVault.get(v.id) ?? [],
    })),
  });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = CreateVaultSchema.parse(body);
    const db = getDb();

    let name = parsed.name ?? "";
    let slugBase = slugify(name || parsed.aiPrompt || "custom-vault");
    let category = parsed.category;
    let entityType = parsed.entityType;
    let tagline = parsed.tagline;
    let summary = parsed.summary;
    let nivritiStatus = parsed.nivritiStatus;
    let nivritiNotes = parsed.nivritiNotes;
    let newsQuery = parsed.newsQuery;
    let keyStats = parsed.keyStats;
    let tags = parsed.tags;
    let timeline = parsed.timeline;

    if (parsed.aiPrompt && parsed.aiPrompt.trim().length > 0) {
      try {
        const draft = await generateStructuredVaultDraft(parsed.aiPrompt.trim());
        name = draft.name;
        slugBase = slugify(draft.slug || draft.name);
        category = draft.category;
        entityType = draft.entityType;
        tagline = draft.tagline;
        summary = draft.summary;
        nivritiStatus = draft.nivritiStatus;
        nivritiNotes = draft.nivritiNotes;
        newsQuery = draft.newsQuery;
        keyStats = draft.keyStats;
        tags = draft.tags;
        timeline = draft.timeline;
      } catch (aiErr) {
        const hint = getAiSetupHint(aiErr);
        return NextResponse.json(
          { error: hint ?? "AI profile generation failed." },
          { status: 400 }
        );
      }
    }

    if (!name.trim()) {
      return NextResponse.json(
        { error: "Name or AI prompt is required" },
        { status: 400 }
      );
    }

    const id = `vault-${slugBase}-${Date.now().toString(36)}`;
    const slug = `${slugBase}-${Date.now().toString(36).slice(-4)}`;

    const [created] = await db
      .insert(interestVaults)
      .values({
        id,
        slug: parsed.aiPrompt ? slugBase : slug,
        name: name.trim(),
        category,
        entityType,
        tagline,
        summary,
        imageUrl: parsed.imageUrl || "/images/hero-universe.jpg",
        coverUrl: parsed.coverUrl || parsed.imageUrl || "/images/hero-universe.jpg",
        nivritiStatus,
        nivritiNotes,
        newsQuery: newsQuery || name.trim(),
        metadata: { keyStats, tags },
        isPinned: true,
        isArchived: false,
        sortOrder: 50,
      })
      .onConflictDoUpdate({
        target: interestVaults.slug,
        set: {
          name: name.trim(),
          tagline,
          summary,
          nivritiStatus,
          nivritiNotes,
          newsQuery: newsQuery || name.trim(),
          metadata: { keyStats, tags },
          isArchived: false,
          updatedAt: new Date(),
        },
      })
      .returning();

    for (let i = 0; i < timeline.length; i++) {
      await db.insert(timelineEvents).values({
        vaultId: created.id,
        eraOrYear: timeline[i].eraOrYear,
        title: timeline[i].title,
        description: timeline[i].description,
        milestoneType: timeline[i].milestoneType,
        sortOrder: i + 1,
      });
    }

    // Best-effort RAG vector indexing
    await upsertKnowledgeVector({
      sourceType: "vault",
      sourceId: created.id,
      title: `${created.name} (${created.category})`,
      content: `${created.tagline}\n${created.summary}\nNivriti: ${created.nivritiStatus} - ${created.nivritiNotes}\nTimeline: ${timeline
        .map((t) => `${t.eraOrYear}: ${t.title} - ${t.description}`)
        .join(" | ")}`,
      metadata: { category: created.category, slug: created.slug },
    });

    invalidateCacheTags(CACHE_TAGS.vaults, CACHE_TAGS.pulse, CACHE_TAGS.graph);
    return NextResponse.json({ vault: created }, { status: 201 });
  } catch (err) {
    console.error("[Vaults POST] Error:", err);
    return NextResponse.json(
      { error: "Failed to create interest vault" },
      { status: 500 }
    );
  }
}
