import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { generateText, Output } from "ai";
import { z } from "zod";
import { getDb } from "@/db";
import { notesPosts, type TeachingOutline } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureInitialDataSeeded } from "@/lib/seed-data";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";
import {
  FAST_MODEL,
  DEFAULT_CHAT_MODEL,
  consumeAiQuota,
  resolveLanguageModel,
  upsertKnowledgeVector,
  getAiSetupHint,
} from "@/lib/ai";

const CreatePostSchema = z.object({
  title: z.string().default(""),
  content: z.string().min(1),
  postType: z
    .enum(["note", "learning", "teaching", "improvement", "reaction", "bookmark"])
    .default("note"),
  tags: z.array(z.string()).default([]),
  imageUrl: z.string().default(""),
  linkedVaultId: z.string().nullable().optional(),
  generateTeachingOutline: z.boolean().default(false),
  dailyStream: z.boolean().default(false),
});

const TeachingOutlineSchema = z.object({
  targetAudience: z.string(),
  duration: z.string(),
  prerequisites: z.array(z.string()),
  sections: z.array(
    z.object({
      heading: z.string(),
      keyPoints: z.array(z.string()),
      exampleIdea: z.string().optional(),
    })
  ),
  practiceTask: z.string(),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await ensureInitialDataSeeded();
  const db = getDb();
  const posts = await db
    .select()
    .from(notesPosts)
    .orderBy(desc(notesPosts.isPinned), desc(notesPosts.createdAt));

  return NextResponse.json({ posts });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = CreatePostSchema.parse(body);
    const db = getDb();

    if (parsed.dailyStream) {
      const now = new Date();
      const dateKey = now.toISOString().slice(0, 10);
      const timeLabel = now.toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      });
      const streamId = `daily-stream-${dateKey}`;
      const line = `- **${timeLabel}** — ${parsed.content.trim()}`;

      const [existingStream] = await db
        .select()
        .from(notesPosts)
        .where(eq(notesPosts.id, streamId))
        .limit(1);

      const nextContent = existingStream
        ? `${existingStream.content}\n${line}`
        : line;

      const [saved] = await db
        .insert(notesPosts)
        .values({
          id: streamId,
          title: `Daily Quick Stream · ${dateKey}`,
          content: nextContent,
          postType: "note",
          tags: ["daily-stream", dateKey],
          aiSummary: `Rapid mobile & daily check-in notes for ${dateKey}.`,
          isPinned: false,
        })
        .onConflictDoUpdate({
          target: notesPosts.id,
          set: {
            content: nextContent,
            updatedAt: new Date(),
          },
        })
        .returning();

      invalidateCacheTags(CACHE_TAGS.posts, CACHE_TAGS.pulse, CACHE_TAGS.graph);
      return NextResponse.json({ post: saved }, { status: 201 });
    }

    let tags = parsed.tags;
    let aiSummary = "";
    let teachingOutline: TeachingOutline | null = null;

    // Best-effort AI enrichment (auto-tags + summary + optional teaching outline)
    try {
  const quota = await consumeAiQuota();
      if (parsed.generateTeachingOutline && quota.allowed) {
        const { output } = await generateText({
          model: resolveLanguageModel(DEFAULT_CHAT_MODEL),
          output: Output.object({ schema: TeachingOutlineSchema }),
          prompt: `Turn this raw software/tech note into a crisp, practical teaching outline so the author can teach it clearly to others:\n\nTitle: ${parsed.title}\nNotes: ${parsed.content}`,
        });
        teachingOutline = output;
      }

      if (tags.length === 0 && quota.allowed) {
        const { output: meta } = await generateText({
          model: resolveLanguageModel(FAST_MODEL),
          output: Output.object({
            schema: z.object({
              tags: z.array(z.string()).max(5),
              summary: z.string(),
            }),
          }),
          prompt: `Extract 2-4 concise tags and a 1-sentence summary for this personal post:\n${parsed.title}\n${parsed.content}`,
        });
        tags = meta.tags;
        aiSummary = meta.summary;
      }
    } catch (aiErr) {
      console.warn("[Posts] AI enrichment skipped:", getAiSetupHint(aiErr) ?? aiErr);
    }

    const id = `post-${crypto.randomUUID()}`;
    const [created] = await db
      .insert(notesPosts)
      .values({
        id,
        title: parsed.title,
        content: parsed.content,
        postType: parsed.postType,
        tags,
        imageUrl: parsed.imageUrl,
        linkedVaultId: parsed.linkedVaultId || null,
        teachingOutline,
        aiSummary,
        isPinned: false,
      })
      .returning();

    await upsertKnowledgeVector({
      sourceType: "post",
      sourceId: created.id,
      title: created.title || `${created.postType} note`,
      content: `${created.content}\nTags: ${created.tags.join(", ")}\n${created.aiSummary}`,
      metadata: { postType: created.postType, tags: created.tags },
    });

    invalidateCacheTags(CACHE_TAGS.posts, CACHE_TAGS.pulse, CACHE_TAGS.graph);
    return NextResponse.json({ post: created }, { status: 201 });
  } catch (err) {
    console.error("[Posts POST] Error:", err);
    return NextResponse.json({ error: "Failed to save post" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const id = String(body.id ?? "");
    if (!id) {
      return NextResponse.json({ error: "Missing id" }, { status: 400 });
    }

    const db = getDb();
    const [existing] = await db
      .select()
      .from(notesPosts)
      .where(eq(notesPosts.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "Post not found" }, { status: 404 });
    }

    let teachingOutline = existing.teachingOutline;
    let aiErrorHint: string | null = null;

    if (body.generateTeachingOutline) {
      try {
        const quota = await consumeAiQuota();
        if (!quota.allowed) {
          aiErrorHint = quota.reason ?? "AI quota limit reached";
        } else {
          const { output } = await generateText({
            model: resolveLanguageModel(DEFAULT_CHAT_MODEL),
            output: Output.object({ schema: TeachingOutlineSchema }),
            prompt: `Turn this note into a clear, practical software teaching lesson plan:\n\nTitle: ${existing.title}\nNotes: ${existing.content}`,
          });
          teachingOutline = output;
        }
      } catch (err) {
        aiErrorHint = getAiSetupHint(err) ?? "AI outline generation failed";
      }
    }

    const [updated] = await db
      .update(notesPosts)
      .set({
        isPinned:
          typeof body.isPinned === "boolean" ? body.isPinned : existing.isPinned,
        isPublic:
          typeof body.isPublic === "boolean" ? body.isPublic : existing.isPublic,
        teachingOutline,
        updatedAt: new Date(),
      })
      .where(eq(notesPosts.id, id))
      .returning();

    invalidateCacheTags(CACHE_TAGS.posts, CACHE_TAGS.pulse, CACHE_TAGS.graph);
    return NextResponse.json({ post: updated, aiWarning: aiErrorHint });
  } catch (err) {
    console.error("[Posts PATCH] Error:", err);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(notesPosts).where(eq(notesPosts.id, id));
  invalidateCacheTags(CACHE_TAGS.posts, CACHE_TAGS.pulse, CACHE_TAGS.graph);
  return NextResponse.json({ deleted: true });
}
