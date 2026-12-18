"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Sparkles,
  Archive,
  Search,
  Clock,
  Shield,
  X,
  Loader2,
  ArrowUpRight,
  Images,
  MapPin,
} from "lucide-react";
import { CATEGORY_META, cn } from "@/lib/utils";
import { ImageUploader } from "@/components/image-uploader";
import type { VaultMetadata } from "@/db/schema";

export type VaultWithTimeline = {
  id: string;
  slug: string;
  name: string;
  category: string;
  entityType: string;
  tagline: string;
  summary: string;
  imageUrl: string;
  coverUrl: string;
  nivritiStatus: string;
  nivritiNotes: string;
  newsQuery: string;
  metadata: VaultMetadata;
  isPinned: boolean;
  isArchived: boolean;
  timeline: Array<{
    id: number;
    eraOrYear: string;
    title: string;
    description: string;
    milestoneType: string;
  }>;
};

export function VaultsClient({
  initialVaults,
}: {
  initialVaults: VaultWithTimeline[];
}) {
  const [vaults, setVaults] = useState<VaultWithTimeline[]>(initialVaults);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [showArchived, setShowArchived] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [createMode, setCreateMode] = useState<"manual" | "ai">("manual");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [aiPrompt, setAiPrompt] = useState("");
  const [name, setName] = useState("");
  const [formCategory, setFormCategory] = useState("custom");
  const [entityType, setEntityType] = useState("player");
  const [tagline, setTagline] = useState("");
  const [summary, setSummary] = useState("");
  const [nivritiStatus, setNivritiStatus] = useState("Active");
  const [nivritiNotes, setNivritiNotes] = useState("");
  const [newsQuery, setNewsQuery] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  async function reloadVaults(archived = showArchived) {
    const res = await fetch(`/api/vaults?archived=${archived}`);
    const data = await res.json();
    if (data.vaults) setVaults(data.vaults);
  }

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const payload =
        createMode === "ai"
          ? { aiPrompt, imageUrl }
          : {
              name,
              category: formCategory,
              entityType,
              tagline,
              summary,
              nivritiStatus,
              nivritiNotes,
              newsQuery: newsQuery || name,
              imageUrl,
            };

      const res = await fetch("/api/vaults", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to create profile");
        setSaving(false);
        return;
      }

      await reloadVaults();
      setModalOpen(false);
      setAiPrompt("");
      setName("");
      setTagline("");
      setSummary("");
      setNivritiNotes("");
      setNewsQuery("");
      setImageUrl("");
    } catch {
      setError("Failed to create profile");
    } finally {
      setSaving(false);
    }
  }

  const activeVaults = vaults.filter((v) => showArchived || !v.isArchived);
  const filtered = activeVaults.filter((v) => {
    if (category !== "all" && v.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        v.name.toLowerCase().includes(q) ||
        v.tagline.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const categories = [
    "all",
    "cricket",
    "kabaddi",
    "football",
    "tollywood",
    "politics",
    "local",
    "tech",
    "custom",
  ];

  const countForCategory = (cat: string) =>
    cat === "all"
      ? activeVaults.length
      : activeVaults.filter((v) => v.category === cat).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Customizable HD Encyclopedia
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Interest{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              Vaults
            </span>
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[var(--text-secondary)]">
            Real HD photo galleries, chronological order, history, live updates,
            and <span className="font-semibold text-[var(--text-primary)]">Nivriti</span>.
            Customize profiles as your likes evolve.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/vaults/kakinada-andhra-pradesh"
            className="surface-elevated inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-4 py-3 text-xs font-semibold text-sky-400 transition hover:border-sky-400/50"
          >
            <MapPin className="h-3.5 w-3.5" />
            Kakinada &amp; AP Spots
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-amber-400 px-5 py-3 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            Add Profile / Topic
          </button>
        </div>
      </div>

      {/* Search & Archive Controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Rohit, India, Mumbai Indians, Messi, Pawan Kalyan..."
            className="surface-card w-full rounded-2xl py-2.5 pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-amber-400 focus:outline-none"
          />
        </div>

        <button
          type="button"
          onClick={async () => {
            const next = !showArchived;
            setShowArchived(next);
            await reloadVaults(next);
          }}
          className={cn(
            "inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-xs font-semibold transition",
            showArchived
              ? "border-amber-400 bg-amber-400 text-zinc-950"
              : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          )}
        >
          <Archive className="h-3.5 w-3.5" />
          {showArchived ? "Showing Archived" : "Show Archived"}
        </button>
      </div>

      {/* Category Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => {
          const count = countForCategory(cat);
          if (cat !== "all" && count === 0) return null;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold capitalize transition",
                category === cat
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              {cat === "all"
                ? `All (${count})`
                : `${CATEGORY_META[cat]?.label ?? cat} (${count})`}
            </button>
          );
        })}
      </div>

      {/* Vaults Grid */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((vault) => {
          const meta = CATEGORY_META[vault.category] ?? CATEGORY_META.custom;
          const coverSrc =
            vault.coverUrl || vault.imageUrl || "/images/hero-universe.jpg";
          const hasSeparateCrest =
            Boolean(vault.imageUrl) &&
            Boolean(vault.coverUrl) &&
            vault.imageUrl !== vault.coverUrl;
          const topStats = (vault.metadata?.keyStats ?? []).slice(0, 2);
          const galleryCount = vault.metadata?.gallery?.length ?? 0;

          return (
            <Link
              key={vault.id}
              href={`/vaults/${vault.slug}`}
              className="surface-card card-interactive group flex flex-col overflow-hidden rounded-3xl"
            >
              <div className="relative aspect-[16/10] overflow-hidden">
                <img
                  src={coverSrc}
                  alt={vault.name}
                  className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />

                <div className="absolute left-3.5 top-3.5 flex items-center gap-2">
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-md",
                      meta.badgeClass
                    )}
                  >
                    {meta.label}
                  </span>
                  {galleryCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-md">
                      <Images className="h-2.5 w-2.5 text-amber-400" />
                      {galleryCount} HD
                    </span>
                  )}
                </div>

                <span className="absolute right-3.5 top-3.5 rounded-full bg-black/65 p-1.5 text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>

                {hasSeparateCrest && (
                  <img
                    src={vault.imageUrl}
                    alt={`${vault.name} emblem`}
                    className="absolute bottom-3 right-3.5 h-11 w-11 rounded-2xl border border-white/20 bg-black/70 object-contain p-1.5 shadow-lg backdrop-blur-md"
                  />
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-bold text-[var(--text-primary)] group-hover:text-amber-400">
                      {vault.name}
                    </h2>
                    <span className="surface-elevated shrink-0 rounded-lg px-2 py-0.5 text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                      {vault.entityType}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {vault.tagline || vault.summary}
                  </p>

                  {topStats.length > 0 && (
                    <div className="mt-3.5 grid grid-cols-2 gap-2">
                      {topStats.map((s) => (
                        <div
                          key={s.label}
                          className="surface-elevated rounded-xl px-2.5 py-1.5"
                        >
                          <p className="truncate text-[10px] text-[var(--text-muted)]">
                            {s.label}
                          </p>
                          <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                            {s.value}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 space-y-1.5 border-t border-[var(--border-hairline)] pt-3 text-[11px]">
                  <div className="flex items-center gap-1.5 text-emerald-400">
                    <Shield className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{vault.nivritiStatus}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                    <Clock className="h-3.5 w-3.5 shrink-0" />
                    <span>{vault.timeline?.length ?? 0} chronological milestones</span>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Add Profile Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Add Customizable Interest Vault
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="surface-elevated mb-5 grid grid-cols-2 gap-2 rounded-2xl p-1">
              <button
                type="button"
                onClick={() => setCreateMode("manual")}
                className={cn(
                  "rounded-xl py-2 text-xs font-bold transition",
                  createMode === "manual"
                    ? "bg-amber-400 text-zinc-950"
                    : "text-[var(--text-secondary)]"
                )}
              >
                Custom Manual Form
              </button>
              <button
                type="button"
                onClick={() => setCreateMode("ai")}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition",
                  createMode === "ai"
                    ? "bg-emerald-400 text-zinc-950"
                    : "text-[var(--text-secondary)]"
                )}
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI Auto-Builder
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-4">
              {createMode === "ai" ? (
                <textarea
                  rows={3}
                  required
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g., Add Jasprit Bumrah (Cricket), Pardeep Narwal (Kabaddi), or SS Rajamouli (Tollywood)"
                  className="surface-elevated w-full rounded-2xl px-3.5 py-2.5 text-xs text-[var(--text-primary)] focus:outline-none"
                />
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Name (e.g. Jasprit Bumrah)"
                      className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                    >
                      <option value="cricket">Cricket</option>
                      <option value="kabaddi">Kabaddi</option>
                      <option value="football">Football</option>
                      <option value="tollywood">Tollywood</option>
                      <option value="politics">Politics</option>
                      <option value="local">Local Radar</option>
                      <option value="tech">Tech &amp; Teaching</option>
                      <option value="custom">Custom</option>
                    </select>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      type="text"
                      value={entityType}
                      onChange={(e) => setEntityType(e.target.value)}
                      placeholder="Type (player / team / movie)"
                      className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      value={nivritiStatus}
                      onChange={(e) => setNivritiStatus(e.target.value)}
                      placeholder="Nivriti / Status"
                      className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                  </div>

                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    placeholder="Short punchy tagline"
                    className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />

                  <textarea
                    rows={3}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Full history & overview..."
                    className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />

                  <textarea
                    rows={2}
                    value={nivritiNotes}
                    onChange={(e) => setNivritiNotes(e.target.value)}
                    placeholder="Nivriti / legacy notes..."
                    className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />

                  <input
                    type="text"
                    value={newsQuery}
                    onChange={(e) => setNewsQuery(e.target.value)}
                    placeholder="RSS news search query"
                    className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </>
              )}

              <ImageUploader value={imageUrl} onChange={setImageUrl} />

              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {createMode === "ai"
                  ? "Generate & Save with AI"
                  : "Save Interest Vault"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
