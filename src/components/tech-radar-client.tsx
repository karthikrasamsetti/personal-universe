"use client";

import { useState } from "react";
import {
  Cpu,
  RefreshCw,
  ExternalLink,
  Bookmark,
  BookOpen,
  Flame,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatRelativeDate } from "@/lib/utils";

type TechArticle = {
  id: string;
  title: string;
  url: string;
  source: string;
  topic: string;
  summary: string;
  score: number;
  tags: string[];
  isBookmarked: boolean;
  publishedAt: string | Date;
};

const TOPICS = ["all", "qa", "agents", "ai", "nextjs", "software", "bookmarked"] as const;

export function TechRadarClient({
  initialArticles,
}: {
  initialArticles: TechArticle[];
}) {
  const [articles, setArticles] = useState<TechArticle[]>(initialArticles);
  const [topic, setTopic] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);

  async function handleSync() {
    setSyncing(true);
    try {
      const res = await fetch("/api/tech", { method: "POST" });
      const data = await res.json();
      if (data.articles) setArticles(data.articles);
      toast.success(`Synced ${data.insertedCount ?? 0} fresh AI & Tech stories!`);
    } catch {
      toast.error("Sync failed");
    } finally {
      setSyncing(false);
    }
  }

  async function handleToggleBookmark(article: TechArticle) {
    const next = !article.isBookmarked;
    setArticles(
      articles.map((a) =>
        a.id === article.id ? { ...a, isBookmarked: next } : a
      )
    );
    await fetch("/api/tech", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: article.id, isBookmarked: next }),
    });
    toast.success(next ? "Bookmarked article" : "Removed bookmark");
  }

  async function handleSaveToStudio(
    article: TechArticle,
    postType: "teaching" | "bookmark"
  ) {
    const res = await fetch("/api/tech", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "save-to-studio",
        articleId: article.id,
        postType,
      }),
    });
    if (res.ok) {
      toast.success(
        postType === "teaching"
          ? "Saved to Teaching Studio as a topic to teach!"
          : "Saved as bookmark in Studio!"
      );
    }
  }

  const filtered = articles.filter((a) => {
    if (topic === "bookmarked" && !a.isBookmarked) return false;
    if (topic !== "all" && topic !== "bookmarked" && a.topic !== topic)
      return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        a.title.toLowerCase().includes(q) ||
        a.source.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Hacker News · Dev.to · AI Engineering Feeds
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            AI &amp; Tech{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              News Radar
            </span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Trending AI agents, RAG, Next.js, and software engineering stories
            ready to read or convert into teaching topics.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSync}
          disabled={syncing}
          className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
        >
          <RefreshCw className={cn("h-4 w-4", syncing && "animate-spin")} />
          {syncing ? "Syncing Tech Feeds..." : "Sync AI & Tech News"}
        </button>
      </div>

      {/* Search & Topics */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter LLM, Agents, Next.js, Postgres, RAG..."
            className="surface-card w-full rounded-2xl py-2.5 pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TOPICS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTopic(t)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition",
                topic === t
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "surface-elevated text-[var(--text-secondary)]"
              )}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center">
          <Cpu className="mx-auto mb-3 h-8 w-8 text-amber-400" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No AI &amp; Tech articles cached yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Click <strong>Sync AI &amp; Tech News</strong> to pull live Hacker
            News, Dev.to, and AI engineering stories.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((a) => (
            <div
              key={a.id}
              className="surface-card card-interactive flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                      {a.source} · {a.topic}
                    </span>
                    {a.score > 0 && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                        <Flame className="h-3 w-3" /> {a.score}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleBookmark(a)}
                    className={cn(
                      "rounded-lg p-1.5 transition",
                      a.isBookmarked
                        ? "bg-amber-400/20 text-amber-400"
                        : "text-[var(--text-muted)] hover:bg-white/10"
                    )}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                  </button>
                </div>

                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 block text-base font-bold leading-snug text-[var(--text-primary)] hover:text-amber-400"
                >
                  {a.title}
                </a>

                {a.summary && (
                  <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">
                    {a.summary}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3 text-[11px]">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveToStudio(a, "teaching")}
                    className="surface-elevated inline-flex items-center gap-1 rounded-xl px-2.5 py-1 font-semibold text-emerald-400 hover:border-emerald-400/40"
                  >
                    <BookOpen className="h-3 w-3" /> Save to Teach
                  </button>
                  <span className="text-[var(--text-muted)]">
                    {formatRelativeDate(a.publishedAt)}
                  </span>
                </div>

                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-amber-400 hover:underline"
                >
                  Read <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
