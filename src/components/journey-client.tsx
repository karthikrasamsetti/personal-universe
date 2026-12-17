"use client";

import { useState } from "react";
import {
  Plus,
  Route,
  Sparkles,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  History,
  Rocket,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageUploader } from "@/components/image-uploader";

export type JourneyEntry = {
  id: string;
  title: string;
  chapter: string;
  category: string;
  dateLabel: string;
  occurredAt: string | Date;
  summary: string;
  details: string;
  imageUrl: string;
  tags: string[];
  highlights: string[];
};

export function JourneyClient({
  initialEntries,
}: {
  initialEntries: JourneyEntry[];
}) {
  const [entries, setEntries] = useState<JourneyEntry[]>(initialEntries);
  const [chapterFilter, setChapterFilter] = useState<"all" | "latest" | "past">(
    "all"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [chapter, setChapter] = useState<"latest" | "past">("latest");
  const [category, setCategory] = useState("tech");
  const [dateLabel, setDateLabel] = useState("Dec 2026");
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [highlightsText, setHighlightsText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const highlights = highlightsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);
      const tags = tagsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/journey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          chapter,
          category,
          dateLabel,
          summary,
          details,
          highlights,
          tags,
          imageUrl,
        }),
      });
      const data = await res.json();
      if (data.entry) {
        setEntries([data.entry, ...entries]);
        setModalOpen(false);
        setTitle("");
        setSummary("");
        setDetails("");
        setHighlightsText("");
        setTagsText("");
        setImageUrl("");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this journey milestone?")) return;
    await fetch(`/api/journey?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setEntries(entries.filter((e) => e.id !== id));
  }

  const latestCount = entries.filter((e) => e.chapter === "latest").length;
  const pastCount = entries.filter((e) => e.chapter === "past").length;

  const filtered =
    chapterFilter === "all"
      ? entries
      : entries.filter((e) => e.chapter === chapterFilter);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Personal Chronicle
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            My{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              Journey
            </span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Everything you&apos;ve built, learned, and lived—connecting your{" "}
            <span className="font-semibold text-[var(--text-primary)]">Past Journey</span> ({pastCount}) with
            your <span className="font-semibold text-emerald-400">Latest Journey</span> ({latestCount}).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
        >
          <Plus className="h-4 w-4" />
          Add Milestone
        </button>
      </div>

      {/* Chapter Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: `Full Timeline (${entries.length})`, icon: Route },
          { id: "latest", label: `Latest Journey (${latestCount})`, icon: Rocket },
          { id: "past", label: `Past Journey (${pastCount})`, icon: History },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setChapterFilter(tab.id as "all" | "latest" | "past")
              }
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                chapterFilter === tab.id
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Visual Timeline */}
      <div className="relative space-y-6 border-l border-[var(--border-hairline)] pl-6">
        {filtered.map((entry) => (
          <div
            key={entry.id}
            className="surface-card card-interactive relative overflow-hidden rounded-3xl"
          >
            <span
              className={cn(
                "absolute -left-[31px] top-7 flex h-4 w-4 items-center justify-center rounded-full border bg-[#06080d]",
                entry.chapter === "latest"
                  ? "border-emerald-400"
                  : "border-sky-400"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  entry.chapter === "latest" ? "bg-emerald-400" : "bg-sky-400"
                )}
              />
            </span>

            {entry.imageUrl && (
              <div className="relative h-52 w-full overflow-hidden">
                <img
                  src={entry.imageUrl}
                  alt={entry.title}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0c1018] via-transparent to-transparent" />
              </div>
            )}

            <div className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full border px-3 py-0.5 text-[11px] font-bold uppercase",
                      entry.chapter === "latest"
                        ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                        : "border-sky-400/35 bg-sky-500/15 text-sky-300"
                    )}
                  >
                    {entry.chapter} Journey
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-300">
                    {entry.dateLabel}
                  </span>
                  <span className="rounded-full border border-white/10 px-2.5 py-0.5 text-[11px] capitalize text-slate-400">
                    {entry.category}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  className="rounded-xl p-1.5 text-slate-500 hover:bg-white/10 hover:text-rose-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <h2 className="mt-3 text-xl font-bold text-[var(--text-primary)]">
                {entry.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                {entry.summary}
              </p>

              {entry.details && (
                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-[var(--text-muted)]">
                  {entry.details}
                </p>
              )}

              {entry.highlights.length > 0 && (
                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {entry.highlights.map((h, i) => (
                    <li
                      key={i}
                      className="surface-elevated flex items-start gap-2 rounded-2xl px-3 py-2 text-xs text-[var(--text-primary)]"
                    >
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              )}

              {entry.tags.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {entry.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-lg bg-white/5 px-2.5 py-0.5 text-[11px] text-slate-400"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Add Journey Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="glass-panel max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Route className="h-4 w-4 text-emerald-400" />
                <h2 className="text-lg font-bold text-white">
                  Add Journey Milestone
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs text-slate-300">Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="What did you build, achieve, or experience?"
                  className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Chapter
                  </label>
                  <select
                    value={chapter}
                    onChange={(e) =>
                      setChapter(e.target.value as "latest" | "past")
                    }
                    className="w-full rounded-xl border border-white/12 bg-[#121824] px-3 py-2 text-xs text-white"
                  >
                    <option value="latest">Latest Journey</option>
                    <option value="past">Past Journey</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-xl border border-white/12 bg-[#121824] px-3 py-2 text-xs text-white"
                  >
                    <option value="tech">Tech / Project</option>
                    <option value="career">Career</option>
                    <option value="achievement">Achievement</option>
                    <option value="learning">Learning</option>
                    <option value="life">Personal Life</option>
                    <option value="travel">Travel</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-slate-300">
                    Date / Era
                  </label>
                  <input
                    type="text"
                    value={dateLabel}
                    onChange={(e) => setDateLabel(e.target.value)}
                    placeholder="e.g. Dec 2026"
                    className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Summary
                </label>
                <textarea
                  rows={2}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Full Story / Reflections
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Highlights (one per line)
                </label>
                <textarea
                  rows={2}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="Shipped v1&#10;Taught 5 teammates"
                  className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="AI, Next.js, Milestone"
                  className="w-full rounded-xl border border-white/12 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs text-slate-300">
                  Photo / Cover
                </label>
                <ImageUploader value={imageUrl} onChange={setImageUrl} />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-sky-400 to-emerald-400 py-3 text-xs font-bold text-slate-950"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Save to My Journey
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
