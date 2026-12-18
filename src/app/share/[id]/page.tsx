import { Suspense } from "react";
import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { BookOpen, ArrowLeft, Sparkles } from "lucide-react";
import { getDb } from "@/db";
import { notesPosts } from "@/db/schema";
import { BrandLogo } from "@/components/brand-logo";
import { MarkdownView } from "@/components/markdown-view";

async function SharedLessonContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const db = getDb();

  const [post] = await db
    .select()
    .from(notesPosts)
    .where(and(eq(notesPosts.id, id), eq(notesPosts.isPublic, true)))
    .limit(1);

  if (!post) {
    return (
      <div className="dot-canvas flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] px-4">
        <div className="surface-card max-w-md space-y-3 rounded-3xl p-6 text-center">
          <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
            Note is Private or Unavailable
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            This lesson has not been published publicly by the owner, or the link has expired.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Universe
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="dot-canvas min-h-[100dvh] bg-[var(--bg-canvas)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl space-y-6">
        <header className="flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size={32} />
            <span className="text-xs font-extrabold tracking-tight text-[var(--text-primary)]">
              Personal Universe · Lesson Share
            </span>
          </Link>
          <Link
            href="/"
            className="surface-elevated inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Home
          </Link>
        </header>

        <article className="surface-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold capitalize text-emerald-400">
              <Sparkles className="h-3 w-3" />
              {post.postType}
            </span>
            {post.tags.map((t) => (
              <span
                key={t}
                className="surface-elevated rounded-full px-2.5 py-0.5 text-[10px] text-[var(--text-muted)]"
              >
                #{t}
              </span>
            ))}
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            {post.title || "Shared Engineering & Teaching Note"}
          </h1>

          <div className="mt-5">
            <MarkdownView content={post.content} />
          </div>

          {post.teachingOutline && (
            <div className="mt-8 space-y-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                  <BookOpen className="h-4 w-4" />
                  Structured Lesson Plan
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {post.teachingOutline.targetAudience} ·{" "}
                  {post.teachingOutline.duration}
                </span>
              </div>

              {post.teachingOutline.sections && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {post.teachingOutline.sections.map((sec, i) => (
                    <div
                      key={i}
                      className="surface-card rounded-2xl p-4"
                    >
                      <p className="text-xs font-bold text-[var(--text-primary)]">
                        {sec.heading}
                      </p>
                      <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                        {sec.keyPoints.map((kp, k) => (
                          <li key={k}>{kp}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {post.teachingOutline.practiceTask && (
                <div className="surface-card rounded-xl p-3 text-xs text-amber-300">
                  <strong>Practice Task:</strong>{" "}
                  {post.teachingOutline.practiceTask}
                </div>
              )}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}

export default function SharedLessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-secondary)]">
          Loading shared note...
        </div>
      }
    >
      <SharedLessonContent params={params} />
    </Suspense>
  );
}
