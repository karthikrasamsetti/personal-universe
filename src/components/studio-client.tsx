"use client";

import { useEffect, useState } from "react";
import {
  Send,
  Sparkles,
  BookOpen,
  Pin,
  Trash2,
  Loader2,
  Lightbulb,
  AlertCircle,
  Copy,
  Presentation,
  ChevronLeft,
  ChevronRight,
  X,
  Brain,
  Layers,
  CheckCircle2,
  Globe,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatRelativeDate } from "@/lib/utils";
import { QaSnippetsDrawer } from "@/components/qa-snippets-drawer";
import { AiEvalDrawer } from "@/components/ai-eval-drawer";
import { ImageUploader } from "@/components/image-uploader";
import { VoiceMicButton } from "@/components/voice-mic-button";
import { MarkdownView } from "@/components/markdown-view";
import type { TeachingOutline } from "@/db/schema";

export type NotePost = {
  id: string;
  title: string;
  content: string;
  postType: string;
  tags: string[];
  imageUrl: string;
  linkedVaultId: string | null;
  teachingOutline: TeachingOutline | null;
  aiSummary: string;
  isPinned: boolean;
  isPublic?: boolean;
  createdAt: string | Date;
};

type VaultOption = { id: string; name: string };

const POST_TYPES = [
  { id: "note", label: "Quick Note" },
  { id: "learning", label: "New Learning" },
  { id: "teaching", label: "What to Teach" },
  { id: "improvement", label: "Self-Improvement" },
  { id: "reaction", label: "Match / Movie Reaction" },
  { id: "bookmark", label: "Snippet / Bookmark" },
] as const;

export function StudioClient({
  initialPosts,
  vaultOptions,
}: {
  initialPosts: NotePost[];
  vaultOptions: VaultOption[];
}) {
  const [posts, setPosts] = useState<NotePost[]>(initialPosts);
  const [filterType, setFilterType] = useState("all");
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [postType, setPostType] = useState<
    "note" | "learning" | "teaching" | "improvement" | "reaction" | "bookmark"
  >("note");
  const [linkedVaultId, setLinkedVaultId] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [generateOutline, setGenerateOutline] = useState(false);
  const [posting, setPosting] = useState(false);
  const [convertingId, setConvertingId] = useState<string | null>(null);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [deckPost, setDeckPost] = useState<NotePost | null>(null);
  const [slideIdx, setSlideIdx] = useState(0);
  const [quizPost, setQuizPost] = useState<NotePost | null>(null);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizRevealed, setQuizRevealed] = useState(false);
  const [flashcardsOpen, setFlashcardsOpen] = useState(false);
  const [flashIdx, setFlashIdx] = useState(0);
  const [flashFlipped, setFlashFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);

  const studyCards = posts.filter((p) =>
    ["learning", "teaching", "improvement"].includes(p.postType)
  );

  const deckSlides = deckPost?.teachingOutline
    ? [
        {
          title: deckPost.title || "Teaching Session",
          subtitle: `${deckPost.teachingOutline.targetAudience ?? "Software Engineers"} · ${deckPost.teachingOutline.duration ?? "20 mins"}`,
          points: deckPost.teachingOutline.prerequisites ?? [],
          footer: "Prerequisites",
        },
        ...(deckPost.teachingOutline.sections ?? []).map((s) => ({
          title: s.heading,
          subtitle: s.exampleIdea ? `Demo: ${s.exampleIdea}` : "",
          points: s.keyPoints,
          footer: "Key Takeaways",
        })),
        ...(deckPost.teachingOutline.practiceTask
          ? [
              {
                title: "Hands-On Practice",
                subtitle: "Apply what you just learned",
                points: [deckPost.teachingOutline.practiceTask],
                footer: "Workshop Challenge",
              },
            ]
          : []),
      ]
    : [];

  useEffect(() => {
    if (!deckPost) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setDeckPost(null);
      if (e.key === "ArrowRight")
        setSlideIdx((i) => Math.min(i + 1, Math.max(0, deckSlides.length - 1)));
      if (e.key === "ArrowLeft") setSlideIdx((i) => Math.max(i - 1, 0));
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deckPost, deckSlides.length]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    setAiWarning(null);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          postType,
          linkedVaultId: linkedVaultId || null,
          imageUrl,
          generateTeachingOutline: generateOutline,
        }),
      });
      const data = await res.json();
      if (data.post) {
        setPosts([data.post, ...posts]);
        setTitle("");
        setContent("");
        setImageUrl("");
        setGenerateOutline(false);
      }
    } finally {
      setPosting(false);
    }
  }

  async function handleTogglePin(post: NotePost) {
    const res = await fetch("/api/posts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: post.id, isPinned: !post.isPinned }),
    });
    const data = await res.json();
    if (data.post) {
      setPosts(posts.map((p) => (p.id === post.id ? data.post : p)));
    }
  }

  async function handleToggleShare(post: NotePost) {
    const nextPublic = !post.isPublic;
    const res = await fetch("/api/posts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: post.id, isPublic: nextPublic }),
    });
    const data = await res.json();
    if (data.post) {
      setPosts(posts.map((p) => (p.id === post.id ? data.post : p)));
      if (nextPublic) {
        const shareUrl = `${window.location.origin}/share/${post.id}`;
        await navigator.clipboard?.writeText(shareUrl).catch(() => {});
        toast.success("Public lesson link enabled & copied!", {
          description: `/share/${post.id}`,
        });
      } else {
        toast.info("Lesson made private again.");
      }
    }
  }

  async function handleGenerateOutline(post: NotePost) {
    setConvertingId(post.id);
    setAiWarning(null);
    try {
      const res = await fetch("/api/posts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: post.id, generateTeachingOutline: true }),
      });
      const data = await res.json();
      if (data.aiWarning) setAiWarning(data.aiWarning);
      if (data.post) {
        setPosts(posts.map((p) => (p.id === post.id ? data.post : p)));
      }
    } finally {
      setConvertingId(null);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/posts?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setPosts(posts.filter((p) => p.id !== id));
  }

  const filtered =
    filterType === "all"
      ? posts
      : posts.filter((p) => p.postType === filterType);

  return (
    <div className="min-w-0 space-y-6">
      <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Personal Stream &amp; Craft
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Notes &amp;{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              Teaching Studio
            </span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Post anything—QA automation learnings, match thoughts, improvement
            experiments, and convert notes into structured lessons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <QaSnippetsDrawer
            onInsertToStudio={(snippetTitle, snippetBody) => {
              setTitle(snippetTitle);
              setContent(snippetBody);
              setPostType("teaching");
            }}
          />
          <AiEvalDrawer
            onSaveToStudio={(evalTitle, evalBody) => {
              setTitle(evalTitle);
              setContent(evalBody);
              setPostType("learning");
            }}
          />
          <button
            type="button"
            disabled={studyCards.length === 0}
            onClick={() => {
              setFlashIdx(0);
              setFlashFlipped(false);
              setFlashcardsOpen(true);
            }}
            className="surface-elevated inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold text-amber-400 transition hover:border-amber-400/40 disabled:opacity-40"
          >
            <Layers className="h-4 w-4" />
            Flashcards Deck ({studyCards.length})
          </button>
        </div>
      </div>

      {aiWarning && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
          <span>{aiWarning}</span>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handlePublish}
        className="surface-card space-y-4 rounded-3xl p-6 shadow-xl"
      >
        <div className="flex flex-wrap gap-2">
          {POST_TYPES.map((pt) => (
            <button
              key={pt.id}
              type="button"
              onClick={() => setPostType(pt.id)}
              className={cn(
                "rounded-full border px-3.5 py-1 text-xs font-semibold transition",
                postType === pt.id
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {pt.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Optional headline (e.g., 'What I learned about Vector Indexes today')"
          className="surface-elevated w-full rounded-2xl px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        <textarea
          rows={4}
          required
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Write anything here... new software learnings, thoughts on Rohit/Messi/PKL, Pawan Kalyan movie notes, or a Kakinada improvement idea."
          className="surface-elevated w-full rounded-2xl px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs text-slate-400">
              Link to Interest Vault (optional)
            </label>
            <select
              value={linkedVaultId}
              onChange={(e) => setLinkedVaultId(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#121824] px-3 py-2 text-xs text-white"
            >
              <option value="">None / General</option>
              {vaultOptions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <ImageUploader
            value={imageUrl}
            onChange={setImageUrl}
            label="Attach Photo"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3">
          <div className="flex flex-wrap items-center gap-3">
            <VoiceMicButton
              onTranscript={(text) =>
                setContent((prev) => (prev ? `${prev} ${text}` : text))
              }
            />
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-emerald-300">
              <input
                type="checkbox"
                checked={generateOutline}
                onChange={(e) => setGenerateOutline(e.target.checked)}
                className="rounded border-white/20 bg-white/5"
              />
              <BookOpen className="h-3.5 w-3.5" />
              Generate Teaching Lesson Outline
            </label>
          </div>

          <button
            type="submit"
            disabled={posting}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-sky-500/20"
          >
            {posting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Post to Universe
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setFilterType("all")}
          className={cn(
            "shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold",
            filterType === "all"
              ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
              : "border-white/10 bg-white/[0.03] text-slate-400"
          )}
        >
          All Posts ({posts.length})
        </button>
        {POST_TYPES.map((pt) => (
          <button
            key={pt.id}
            type="button"
            onClick={() => setFilterType(pt.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold",
              filterType === pt.id
                ? "border-sky-400/50 bg-sky-500/20 text-sky-200"
                : "border-white/10 bg-white/[0.03] text-slate-400"
            )}
          >
            {pt.label}
          </button>
        ))}
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {filtered.map((post) => (
          <article key={post.id} className="surface-card min-w-0 overflow-hidden rounded-3xl p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="rounded-full border border-sky-400/30 bg-sky-500/15 px-3 py-0.5 text-[11px] font-bold capitalize text-sky-300">
                  {post.postType}
                </span>
                <span className="text-[11px] text-slate-500">
                  {formatRelativeDate(post.createdAt)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {!post.teachingOutline && (
                  <button
                    type="button"
                    disabled={convertingId === post.id}
                    onClick={() => handleGenerateOutline(post)}
                    className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                  >
                    {convertingId === post.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    Turn into Teaching Plan
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleToggleShare(post)}
                  title={post.isPublic ? "Public link active — click to make private" : "Publish read-only share link"}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-medium transition",
                    post.isPublic
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                      : "border-white/10 bg-white/[0.03] text-slate-400 hover:text-emerald-300"
                  )}
                >
                  <Globe className="h-3 w-3" />
                  {post.isPublic ? "Public" : "Share"}
                </button>
                {post.isPublic && (
                  <button
                    type="button"
                    onClick={() => {
                      const shareUrl = `${window.location.origin}/share/${post.id}`;
                      navigator.clipboard.writeText(shareUrl);
                      toast.success("Public URL copied!");
                    }}
                    title="Copy public share URL"
                    className="rounded-xl p-1.5 text-emerald-300 hover:bg-emerald-500/15"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(post.content);
                    toast.success("Copied to clipboard");
                  }}
                  title="Copy content"
                  className="rounded-xl p-1.5 text-slate-500 hover:bg-white/10 hover:text-amber-300"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePin(post)}
                  className={cn(
                    "rounded-xl p-1.5 transition",
                    post.isPinned
                      ? "bg-amber-500/20 text-amber-300"
                      : "text-slate-500 hover:bg-white/10"
                  )}
                >
                  <Pin className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(post.id)}
                  className="rounded-xl p-1.5 text-slate-500 hover:bg-white/10 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {post.title && (
              <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)]">{post.title}</h2>
            )}

            <div className="mt-2">
              <MarkdownView content={post.content} />
            </div>

            {post.imageUrl && (
              <img
                src={post.imageUrl}
                alt={post.title || "Post attachment"}
                className="mt-4 max-h-80 w-full rounded-2xl border border-white/10 object-cover"
              />
            )}

            {post.teachingOutline && (
              <div className="mt-5 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                    <BookOpen className="h-4 w-4" />
                    Teaching Lesson Blueprint
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-300">
                      {post.teachingOutline.targetAudience} ·{" "}
                      {post.teachingOutline.duration}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDeckPost(post);
                        setSlideIdx(0);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3 py-1 text-[11px] font-bold text-zinc-950 hover:bg-emerald-300"
                    >
                      <Presentation className="h-3 w-3" />
                      Present Slides
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuizPost(post);
                        setQuizIdx(0);
                        setQuizRevealed(false);
                      }}
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1 text-[11px] font-bold text-zinc-950 hover:bg-amber-300"
                    >
                      <Brain className="h-3 w-3" />
                      Rehearse
                    </button>
                  </div>
                </div>

                {post.teachingOutline.sections && (
                  <div className="mt-4 grid gap-3 md:grid-cols-2">
                    {post.teachingOutline.sections.map((sec, i) => (
                      <div
                        key={i}
                        className="rounded-2xl border border-white/8 bg-[#0c1018] p-4"
                      >
                        <p className="text-xs font-semibold text-white">
                          {sec.heading}
                        </p>
                        <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] text-slate-300">
                          {sec.keyPoints.map((kp, j) => (
                            <li key={j}>{kp}</li>
                          ))}
                        </ul>
                        {sec.exampleIdea && (
                          <p className="mt-2 text-[11px] text-emerald-300/90">
                            Demo idea: {sec.exampleIdea}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {post.teachingOutline.practiceTask && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-white/[0.04] p-3 text-xs text-slate-200">
                    <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span>
                      <strong>Hands-on Exercise:</strong>{" "}
                      {post.teachingOutline.practiceTask}
                    </span>
                  </div>
                )}
              </div>
            )}

            {post.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-400"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {/* Full-Screen Teaching Presentation Slides */}
      {deckPost && deckSlides[slideIdx] && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-[#09090b] p-6 sm:p-12"
          onClick={() => setDeckPost(null)}
        >
          <div
            className="mx-auto flex w-full max-w-4xl items-center justify-between text-xs text-zinc-400"
            onClick={(e) => e.stopPropagation()}
          >
            <span>
              Slide {slideIdx + 1} / {deckSlides.length} ·{" "}
              {deckSlides[slideIdx].footer}
            </span>
            <button
              type="button"
              onClick={() => setDeckPost(null)}
              className="rounded-xl bg-white/10 p-2 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div
            className="mx-auto my-auto w-full max-w-4xl rounded-3xl border border-zinc-800 bg-[#111216] p-8 sm:p-12 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-editorial text-3xl text-amber-300 sm:text-5xl">
              {deckSlides[slideIdx].title}
            </h2>
            {deckSlides[slideIdx].subtitle && (
              <p className="mt-3 text-sm font-medium text-emerald-300 sm:text-base">
                {deckSlides[slideIdx].subtitle}
              </p>
            )}
            <ul className="mt-8 space-y-4">
              {deckSlides[slideIdx].points.map((pt, i) => (
                <li
                  key={i}
                  className="flex items-start gap-3 text-base text-zinc-100 sm:text-xl"
                >
                  <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber-400" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="mx-auto flex w-full max-w-4xl items-center justify-between"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              disabled={slideIdx === 0}
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </button>
            <button
              type="button"
              disabled={slideIdx >= deckSlides.length - 1}
              onClick={() =>
                setSlideIdx((i) => Math.min(deckSlides.length - 1, i + 1))
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 disabled:opacity-40"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Flashcards Spaced-Repetition Modal */}
      {flashcardsOpen && studyCards.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setFlashcardsOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-amber-400" />
                <span className="text-xs font-bold text-amber-400">
                  Flashcard {(flashIdx % studyCards.length) + 1} /{" "}
                  {studyCards.length}
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                  Mastered: {masteredIds.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setFlashcardsOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const card = studyCards[flashIdx % studyCards.length];
              if (!card) return null;
              const isMastered = masteredIds.includes(card.id);
              return (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setFlashFlipped((f) => !f)}
                    className="surface-elevated block min-h-[210px] w-full rounded-2xl p-6 text-left transition hover:border-amber-400/40"
                  >
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      {flashFlipped
                        ? "Back · Answer & Key Takeaways (Click to flip)"
                        : `Front · ${card.postType} Recall Prompt (Click to flip)`}
                    </p>
                    {!flashFlipped ? (
                      <div className="mt-4">
                        <h3 className="text-lg font-extrabold text-[var(--text-primary)]">
                          {card.title || card.content.slice(0, 90)}
                        </h3>
                        {card.tags.length > 0 && (
                          <p className="mt-3 text-xs text-[var(--text-muted)]">
                            Topics: {card.tags.join(" · ")}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="mt-3 space-y-2">
                        <p className="whitespace-pre-line text-sm leading-relaxed text-[var(--text-primary)]">
                          {card.aiSummary || card.content}
                        </p>
                        {card.teachingOutline?.sections &&
                          card.teachingOutline.sections.length > 0 && (
                            <ul className="list-disc space-y-1 pl-4 text-xs text-emerald-300">
                              {card.teachingOutline.sections.map((s, idx) => (
                                <li key={idx}>
                                  <strong>{s.heading}:</strong>{" "}
                                  {s.keyPoints[0] ?? ""}
                                </li>
                              ))}
                            </ul>
                          )}
                      </div>
                    )}
                  </button>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setFlashIdx(
                          (i) => (i - 1 + studyCards.length) % studyCards.length
                        );
                        setFlashFlipped(false);
                      }}
                      className="surface-elevated rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      Previous
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setMasteredIds((prev) =>
                          isMastered
                            ? prev.filter((id) => id !== card.id)
                            : [...prev, card.id]
                        );
                      }}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition",
                        isMastered
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "surface-elevated text-emerald-400"
                      )}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isMastered ? "Mastered ✓" : "Mark Mastered"}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setFlashIdx((i) => (i + 1) % studyCards.length);
                        setFlashFlipped(false);
                      }}
                      className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
                    >
                      Next Card →
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Interactive Teaching Rehearsal / Quiz Modal */}
      {quizPost && quizPost.teachingOutline?.sections && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setQuizPost(null)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-400">
                <Brain className="h-4 w-4" />
                Teaching Rehearsal Card {quizIdx + 1} /{" "}
                {quizPost.teachingOutline.sections.length}
              </span>
              <button
                type="button"
                onClick={() => setQuizPost(null)}
                className="rounded-lg p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {(() => {
              const sec = quizPost.teachingOutline!.sections![quizIdx];
              if (!sec) return null;
              return (
                <div className="space-y-4">
                  <div className="surface-elevated rounded-2xl p-5">
                    <p className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
                      Explain this section out loud before revealing:
                    </p>
                    <h3 className="mt-1.5 text-lg font-bold text-[var(--text-primary)]">
                      {sec.heading}
                    </h3>
                  </div>

                  {quizRevealed ? (
                    <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
                      <p className="mb-2 text-xs font-bold text-emerald-300">
                        Key Points to Cover:
                      </p>
                      <ul className="list-disc space-y-1.5 pl-4 text-xs text-[var(--text-primary)]">
                        {sec.keyPoints.map((kp, i) => (
                          <li key={i}>{kp}</li>
                        ))}
                      </ul>
                      {sec.exampleIdea && (
                        <p className="mt-2.5 text-xs text-amber-300">
                          Demo idea: {sec.exampleIdea}
                        </p>
                      )}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setQuizRevealed(true)}
                      className="w-full rounded-2xl bg-amber-400 py-3 text-xs font-bold text-zinc-950"
                    >
                      Reveal Key Points
                    </button>
                  )}

                  <div className="flex justify-between pt-2">
                    <button
                      type="button"
                      disabled={quizIdx === 0}
                      onClick={() => {
                        setQuizIdx((i) => Math.max(0, i - 1));
                        setQuizRevealed(false);
                      }}
                      className="surface-elevated rounded-xl px-4 py-2 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const total =
                          quizPost.teachingOutline!.sections!.length;
                        if (quizIdx + 1 >= total) {
                          setQuizPost(null);
                          toast.success("Rehearsal complete — ready to teach!");
                        } else {
                          setQuizIdx((i) => i + 1);
                          setQuizRevealed(false);
                        }
                      }}
                      className="rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950"
                    >
                      {quizIdx + 1 >=
                      quizPost.teachingOutline!.sections!.length
                        ? "Finish Rehearsal"
                        : "Next Card →"}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
}
