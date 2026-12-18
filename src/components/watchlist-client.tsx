"use client";

import { useState } from "react";
import {
  BookmarkCheck,
  Plus,
  Star,
  Trash2,
  X,
  Loader2,
  CheckCircle2,
  Clock,
  Play,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ImageUploader } from "@/components/image-uploader";

type WatchItem = {
  id: string;
  title: string;
  domain: string;
  status: string;
  rating: number | null;
  releaseOrDate: string;
  notes: string;
  imageUrl: string;
};

const DOMAINS = ["all", "tollywood", "cricket", "football", "kabaddi", "tech", "book"];
const STATUS_CYCLE = ["queued", "watching", "completed"] as const;

export function WatchlistClient({
  initialItems,
}: {
  initialItems: WatchItem[];
}) {
  const [items, setItems] = useState<WatchItem[]>(initialItems);
  const [domainFilter, setDomainFilter] = useState("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState("tollywood");
  const [status, setStatus] = useState<"queued" | "watching" | "completed">("queued");
  const [releaseOrDate, setReleaseOrDate] = useState("");
  const [notes, setNotes] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/watchlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          domain,
          status,
          releaseOrDate,
          notes,
          imageUrl,
        }),
      });
      const data = await res.json();
      if (data.item) {
        setItems([data.item, ...items]);
        setModalOpen(false);
        setTitle("");
        setReleaseOrDate("");
        setNotes("");
        setImageUrl("");
        toast.success("Added to your queue!");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCycleStatus(item: WatchItem) {
    const idx = STATUS_CYCLE.indexOf(item.status as (typeof STATUS_CYCLE)[number]);
    const nextStatus = STATUS_CYCLE[(idx + 1) % STATUS_CYCLE.length];
    setItems(items.map((i) => (i.id === item.id ? { ...i, status: nextStatus } : i)));
    await fetch("/api/watchlist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, status: nextStatus }),
    });
    toast.success(`${item.title} -> ${nextStatus}`);
  }

  async function handleSetRating(item: WatchItem, rating: number) {
    setItems(items.map((i) => (i.id === item.id ? { ...i, rating } : i)));
    await fetch("/api/watchlist", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, rating }),
    });
  }

  async function handleDelete(id: string) {
    await fetch(`/api/watchlist?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setItems(items.filter((i) => i.id !== id));
    toast.success("Removed from queue");
  }

  const filtered =
    domainFilter === "all"
      ? items
      : items.filter((i) => i.domain === domainFilter);

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Movies · Matches · Books
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Watchlist &amp;{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              Queue
            </span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Track awaited Tollywood movies, upcoming Cricket/Barça/PKL runs, and
            tech books to master &amp; teach.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
        >
          <Plus className="h-4 w-4" /> Add to Queue
        </button>
      </div>

      {/* Domain Filters */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {DOMAINS.map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => setDomainFilter(d)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold capitalize transition",
              domainFilter === d
                ? "border-amber-400 bg-amber-400 text-zinc-950"
                : "surface-elevated text-[var(--text-secondary)]"
            )}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Queue Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const StatusIcon =
            item.status === "completed"
              ? CheckCircle2
              : item.status === "watching"
                ? Play
                : Clock;

          return (
            <div
              key={item.id}
              className="surface-card card-interactive flex flex-col overflow-hidden rounded-3xl"
            >
              {item.imageUrl && (
                <div className="relative h-40 overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="h-full w-full object-cover object-top"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-300 backdrop-blur">
                    {item.domain}
                  </span>
                </div>
              )}

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      {item.title}
                    </h2>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {item.releaseOrDate && (
                    <p className="mt-0.5 text-[11px] font-semibold text-amber-400">
                      {item.releaseOrDate}
                    </p>
                  )}
                  {item.notes && (
                    <p className="mt-2 text-xs text-[var(--text-secondary)]">
                      {item.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3">
                  <button
                    type="button"
                    onClick={() => handleCycleStatus(item)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold capitalize transition",
                      item.status === "completed"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : item.status === "watching"
                          ? "bg-amber-400/20 text-amber-400"
                          : "bg-white/10 text-[var(--text-secondary)]"
                    )}
                  >
                    <StatusIcon className="h-3 w-3" />
                    {item.status}
                  </button>

                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => handleSetRating(item, star)}
                        className="p-0.5"
                      >
                        <Star
                          className={cn(
                            "h-3.5 w-3.5 transition",
                            (item.rating ?? 0) >= star
                              ? "fill-amber-400 text-amber-400"
                              : "text-[var(--text-muted)]"
                          )}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookmarkCheck className="h-4 w-4 text-amber-400" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Add to Queue
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Movie, match, series, or book title"
                className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-xs text-[var(--text-primary)]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="tollywood">Tollywood</option>
                  <option value="cricket">Cricket</option>
                  <option value="football">Football</option>
                  <option value="kabaddi">Kabaddi</option>
                  <option value="tech">Tech</option>
                  <option value="book">Book</option>
                </select>
                <select
                  value={status}
                  onChange={(e) =>
                    setStatus(e.target.value as "queued" | "watching" | "completed")
                  }
                  className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="queued">Queued</option>
                  <option value="watching">Watching</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <input
                type="text"
                value={releaseOrDate}
                onChange={(e) => setReleaseOrDate(e.target.value)}
                placeholder="Release date or season (e.g. Summer 2027)"
                className="surface-elevated w-full rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)]"
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Quick notes..."
                className="surface-elevated w-full rounded-xl px-3.5 py-2 text-xs text-[var(--text-primary)]"
              />
              <ImageUploader value={imageUrl} onChange={setImageUrl} />
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-2.5 text-xs font-bold text-zinc-950"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Item
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
