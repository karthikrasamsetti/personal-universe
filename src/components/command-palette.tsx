"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Search,
  Compass,
  NotebookPen,
  Route,
  Newspaper,
  BookmarkCheck,
  Briefcase,
  X,
  ArrowRight,
  Loader2,
} from "lucide-react";

type SearchResults = {
  vaults: Array<{ id: string; slug: string; name: string; category: string }>;
  posts: Array<{ id: string; title: string; postType: string; content: string }>;
  journeys: Array<{ id: string; title: string; chapter: string; dateLabel: string }>;
  news: Array<{ id: string; title: string; url: string; source: string }>;
  watchlist: Array<{ id: string; title: string; domain: string; status: string }>;
  jobs?: Array<{ id: string; title: string; company: string; status: string }>;
};

export function CommandPalette({
  open,
  onClose,
  onQuickCapture,
}: {
  open: boolean;
  onClose: () => void;
  onQuickCapture: () => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<SearchResults>({
    vaults: [],
    posts: [],
    journeys: [],
    news: [],
    watchlist: [],
    jobs: [],
  });

  useEffect(() => {
    if (!open) return;
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok && active) {
          const data = await res.json();
          setResults(data);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, open]);

  if (!open) return null;

  function go(href: string) {
    onClose();
    router.push(href);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="surface-card w-full max-w-2xl overflow-hidden rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
          <Search className="h-4 w-4 text-amber-400" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to vaults, notes, journey, news, or watchlist..."
            className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {loading && <Loader2 className="h-4 w-4 animate-spin text-amber-400" />}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-4 text-xs">
          {/* Quick Actions */}
          <div>
            <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              Quick Actions
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onQuickCapture();
                }}
                className="surface-elevated flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left font-medium text-[var(--text-primary)] transition hover:border-amber-400/50"
              >
                <NotebookPen className="h-3.5 w-3.5 text-amber-400" />
                Quick Capture
              </button>
              <button
                type="button"
                onClick={() => go("/pulse")}
                className="surface-elevated flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left font-medium text-[var(--text-primary)] transition hover:border-amber-400/50"
              >
                <Newspaper className="h-3.5 w-3.5 text-sky-400" />
                Daily Pulse
              </button>
              <button
                type="button"
                onClick={() => go("/ai")}
                className="surface-elevated flex items-center gap-2 rounded-2xl px-3 py-2.5 text-left font-medium text-[var(--text-primary)] transition hover:border-amber-400/50"
              >
                <ArrowRight className="h-3.5 w-3.5 text-emerald-400" />
                AI Second Brain
              </button>
            </div>
          </div>

          {results.vaults.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                Interest Vaults
              </p>
              <div className="space-y-1">
                {results.vaults.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => go(`/vaults/${v.slug}`)}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white/5"
                  >
                    <span className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                      <Compass className="h-3.5 w-3.5 text-amber-400" />
                      {v.name}
                    </span>
                    <span className="text-[10px] uppercase text-[var(--text-muted)]">
                      {v.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.posts.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                Notes &amp; Teaching Studio
              </p>
              <div className="space-y-1">
                {results.posts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => go("/studio")}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white/5"
                  >
                    <span className="flex items-center gap-2 truncate text-[var(--text-primary)]">
                      <NotebookPen className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span className="truncate">{p.title || p.content}</span>
                    </span>
                    <span className="ml-2 shrink-0 text-[10px] uppercase text-[var(--text-muted)]">
                      {p.postType}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.journeys.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                My Journey
              </p>
              <div className="space-y-1">
                {results.journeys.map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => go("/journey")}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white/5"
                  >
                    <span className="flex items-center gap-2 text-[var(--text-primary)]">
                      <Route className="h-3.5 w-3.5 text-sky-400" />
                      {j.title}
                    </span>
                    <span className="text-[10px] text-[var(--text-muted)]">
                      {j.dateLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.jobs && results.jobs.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                Tech Jobs Radar
              </p>
              <div className="space-y-1">
                {results.jobs.map((job) => (
                  <button
                    key={job.id}
                    type="button"
                    onClick={() => go("/jobs")}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white/5"
                  >
                    <span className="flex items-center gap-2 truncate text-[var(--text-primary)]">
                      <Briefcase className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span className="truncate">
                        {job.title} · {job.company}
                      </span>
                    </span>
                    <span className="ml-2 shrink-0 text-[10px] uppercase text-[var(--text-muted)]">
                      {job.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {results.watchlist.length > 0 && (
            <div>
              <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                Watchlist Queue
              </p>
              <div className="space-y-1">
                {results.watchlist.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => go("/watchlist")}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition hover:bg-white/5"
                  >
                    <span className="flex items-center gap-2 text-[var(--text-primary)]">
                      <BookmarkCheck className="h-3.5 w-3.5 text-rose-400" />
                      {w.title}
                    </span>
                    <span className="text-[10px] uppercase text-[var(--text-muted)]">
                      {w.status}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
