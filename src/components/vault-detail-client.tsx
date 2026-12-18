"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  Archive,
  Edit3,
  Plus,
  Shield,
  Clock,
  ExternalLink,
  Loader2,
  Check,
  Trash2,
  Newspaper,
  BookOpen,
  Images,
  Search,
  ChevronLeft,
  ChevronRight,
  X,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_META, cn, formatRelativeDate } from "@/lib/utils";
import { ImageUploader } from "@/components/image-uploader";
import {
  LocalSpotsWidget,
  type LocalSpot,
} from "@/components/local-spots-widget";
import type { VaultMetadata } from "@/db/schema";

type TimelineItem = {
  id: number;
  eraOrYear: string;
  title: string;
  description: string;
  milestoneType: string;
  sortOrder: number;
};

type NewsItem = {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string | Date;
};

type VaultDetail = {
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
};

export function VaultDetailClient({
  initialVault,
  initialTimeline,
  initialNews,
  initialSpots = [],
}: {
  initialVault: VaultDetail;
  initialTimeline: TimelineItem[];
  initialNews: NewsItem[];
  initialSpots?: LocalSpot[];
}) {
  const router = useRouter();
  const [vault, setVault] = useState<VaultDetail>(initialVault);
  const [timeline, setTimeline] = useState<TimelineItem[]>(initialTimeline);
  const [activeTab, setActiveTab] = useState<
    "all" | "gallery" | "history" | "order" | "news"
  >("all");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  // Lightbox
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Web HD Image Search
  const [webSearchOpen, setWebSearchOpen] = useState(false);
  const [webQuery, setWebQuery] = useState(vault.name);
  const [searchingWeb, setSearchingWeb] = useState(false);
  const [pasteImageUrl, setPasteImageUrl] = useState("");
  const [pasteCaption, setPasteCaption] = useState("");
  const [webResults, setWebResults] = useState<
    Array<{ url: string; caption: string; source: string }>
  >([]);

  // Edit fields
  const [tagline, setTagline] = useState(vault.tagline);
  const [summary, setSummary] = useState(vault.summary);
  const [nivritiStatus, setNivritiStatus] = useState(vault.nivritiStatus);
  const [nivritiNotes, setNivritiNotes] = useState(vault.nivritiNotes);
  const [newsQuery, setNewsQuery] = useState(vault.newsQuery);
  const [imageUrl, setImageUrl] = useState(vault.imageUrl);
  const [coverUrl, setCoverUrl] = useState(vault.coverUrl);

  // Milestone form
  const [addingMilestone, setAddingMilestone] = useState(false);
  const [eraOrYear, setEraOrYear] = useState("");
  const [mTitle, setMTitle] = useState("");
  const [mDesc, setMDesc] = useState("");
  const [mType, setMType] = useState("milestone");

  // Milestone inline edit
  const [editingMilestoneId, setEditingMilestoneId] = useState<number | null>(
    null
  );
  const [editEra, setEditEra] = useState("");
  const [editMTitle, setEditMTitle] = useState("");
  const [editMDesc, setEditMDesc] = useState("");
  const [editMType, setEditMType] = useState("milestone");
  const [newWatchItem, setNewWatchItem] = useState("");

  const gallery = vault.metadata?.gallery ?? [];
  const meta = CATEGORY_META[vault.category] ?? CATEGORY_META.custom;
  const heroBg =
    vault.coverUrl ||
    gallery[0]?.url ||
    vault.imageUrl ||
    "/images/hero-universe.jpg";
  const hasSeparateCrest =
    Boolean(vault.imageUrl) &&
    Boolean(vault.coverUrl) &&
    vault.imageUrl !== vault.coverUrl;

  useEffect(() => {
    if (lightboxIdx === null) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight")
        setLightboxIdx((i) => (i === null ? null : (i + 1) % gallery.length));
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) =>
          i === null ? null : (i - 1 + gallery.length) % gallery.length
        );
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIdx, gallery.length]);

  async function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/vaults/${vault.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tagline,
          summary,
          nivritiStatus,
          nivritiNotes,
          newsQuery,
          imageUrl,
          coverUrl: coverUrl || imageUrl,
        }),
      });
      const data = await res.json();
      if (data.vault) {
        setVault(data.vault);
        toast.success("Profile updated!");
      }
      setEditing(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleAddMilestone(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/vaults/${vault.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addTimelineEvent: {
            eraOrYear,
            title: mTitle,
            description: mDesc,
            milestoneType: mType,
          },
        }),
      });
      const data = await res.json();
      if (data.timeline) {
        setTimeline(data.timeline);
        toast.success("Milestone added to timeline");
      }
      setEraOrYear("");
      setMTitle("");
      setMDesc("");
      setAddingMilestone(false);
    } finally {
      setSaving(false);
    }
  }

  function startEditMilestone(ev: TimelineItem) {
    setEditingMilestoneId(ev.id);
    setEditEra(ev.eraOrYear);
    setEditMTitle(ev.title);
    setEditMDesc(ev.description);
    setEditMType(ev.milestoneType);
  }

  async function handleUpdateMilestone(e: React.FormEvent) {
    e.preventDefault();
    if (editingMilestoneId === null) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/vaults/${vault.id}/timeline`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: editingMilestoneId,
          eraOrYear: editEra,
          title: editMTitle,
          description: editMDesc,
          milestoneType: editMType,
        }),
      });
      const data = await res.json();
      if (res.ok && data.timeline) {
        setTimeline(data.timeline);
        setEditingMilestoneId(null);
        toast.success("Milestone updated!");
      } else {
        toast.error(data.error ?? "Could not update milestone");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteMilestone(eventId: number) {
    setSaving(true);
    try {
      const res = await fetch(
        `/api/vaults/${vault.id}/timeline?eventId=${eventId}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (res.ok && data.timeline) {
        setTimeline(data.timeline);
        if (editingMilestoneId === eventId) setEditingMilestoneId(null);
        toast.success("Milestone removed");
      } else {
        toast.error(data.error ?? "Could not remove milestone");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleMoveMilestone(eventId: number, direction: "up" | "down") {
    setSaving(true);
    try {
      const res = await fetch(`/api/vaults/${vault.id}/timeline`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId, direction }),
      });
      const data = await res.json();
      if (res.ok && data.timeline) {
        setTimeline(data.timeline);
      } else {
        toast.error(data.error ?? "Could not reorder milestone");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSetHeroFocus(focus: "top" | "center" | "contain") {
    const res = await fetch(`/api/vaults/${vault.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ metadata: { imageFocus: focus } }),
    });
    const data = await res.json();
    if (res.ok && data.vault) {
      setVault(data.vault);
      toast.success(`Portrait framing: ${focus}`);
    }
  }

  const checklist = vault.metadata?.watchlist ?? [];

  async function saveWatchlist(nextList: string[]) {
    setSaving(true);
    try {
      const res = await fetch(`/api/vaults/${vault.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          metadata: {
            watchlist: nextList,
          },
        }),
      });
      const data = await res.json();
      if (res.ok && data.vault) {
        setVault(data.vault);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleWatchItem(idx: number) {
    const item = checklist[idx];
    if (!item) return;
    const isDone = item.startsWith("[x] ");
    const clean = item.replace(/^\[(x| )\]\s*/i, "");
    const next = [...checklist];
    next[idx] = isDone ? `[ ] ${clean}` : `[x] ${clean}`;
    await saveWatchlist(next);
  }

  async function handleAddWatchItem(e: React.FormEvent) {
    e.preventDefault();
    const label = newWatchItem.trim();
    if (!label) return;
    const formatted = label.startsWith("[") ? label : `[ ] ${label}`;
    await saveWatchlist([...checklist, formatted]);
    setNewWatchItem("");
    toast.success("Added to checklist!");
  }

  async function handleRemoveWatchItem(idx: number) {
    const next = checklist.filter((_, i) => i !== idx);
    await saveWatchlist(next);
  }

  async function handleSearchWebImages(e: React.FormEvent) {
    e.preventDefault();
    if (!webQuery.trim()) return;
    setSearchingWeb(true);
    try {
      const res = await fetch(
        `/api/vaults/${vault.id}/gallery?q=${encodeURIComponent(webQuery.trim())}`
      );
      const data = await res.json();
      setWebResults(data.results ?? []);
      if ((data.results ?? []).length === 0) {
        toast.info("No HD photos matched that query—try another name or keyword.");
      }
    } finally {
      setSearchingWeb(false);
    }
  }

  async function handleAddToGallery(
    url: string,
    caption: string,
    setAsCover = false,
    setAsAvatar = false
  ) {
    const res = await fetch(`/api/vaults/${vault.id}/gallery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url, caption, setAsCover, setAsAvatar }),
    });
    const data = await res.json();
    if (data.vault) {
      setVault(data.vault);
      toast.success(
        setAsAvatar
          ? "Added & set as Profile Avatar!"
          : setAsCover
            ? "Added & set as Cover Banner!"
            : "Added to HD Gallery!"
      );
    }
  }

  async function handleRemoveFromGallery(url: string) {
    const res = await fetch(
      `/api/vaults/${vault.id}/gallery?url=${encodeURIComponent(url)}`,
      { method: "DELETE" }
    );
    const data = await res.json();
    if (data.vault) {
      setVault(data.vault);
      setLightboxIdx(null);
      toast.success("Removed from gallery");
    }
  }

  async function handleSetAvatar(url: string) {
    const res = await fetch(`/api/vaults/${vault.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ imageUrl: url }),
    });
    const data = await res.json();
    if (data.vault) {
      setVault(data.vault);
      setImageUrl(url);
      toast.success("Updated Profile Avatar!");
    }
  }

  async function handleToggleArchive() {
    const res = await fetch(`/api/vaults/${vault.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isArchived: !vault.isArchived }),
    });
    const data = await res.json();
    if (data.vault) {
      setVault(data.vault);
      toast.success(data.vault.isArchived ? "Archived" : "Restored");
    }
  }

  async function handleDelete() {
    if (!confirm(`Delete ${vault.name} permanently?`)) return;
    await fetch(`/api/vaults/${vault.id}`, { method: "DELETE" });
    router.push("/vaults");
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/vaults"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Vaults
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setWebSearchOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950 hover:bg-amber-300"
          >
            <Search className="h-3.5 w-3.5" />
            Find HD Photos
          </button>

          <button
            type="button"
            onClick={() => setEditing(!editing)}
            className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            <Edit3 className="h-3.5 w-3.5" />
            {editing ? "Cancel" : "Edit"}
          </button>

          <button
            type="button"
            onClick={handleToggleArchive}
            className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium text-amber-400"
          >
            <Archive className="h-3.5 w-3.5" />
            {vault.isArchived ? "Restore" : "Archive"}
          </button>

          <button
            type="button"
            onClick={handleDelete}
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Magazine Hero */}
      <div className="surface-card overflow-hidden rounded-3xl shadow-2xl">
        <div className="relative h-64 sm:h-80">
          <img
            src={heroBg}
            alt={vault.name}
            className={cn(
              "h-full w-full transition-all",
              vault.metadata?.imageFocus === "contain"
                ? "bg-black/80 object-contain p-4"
                : vault.metadata?.imageFocus === "center"
                  ? "object-cover object-center"
                  : "object-cover object-top"
            )}
          />
          <div className="absolute right-4 top-4 z-10 flex items-center gap-1 rounded-full border border-white/15 bg-black/60 p-1 backdrop-blur">
            {(["top", "center", "contain"] as const).map((focus) => {
              const active =
                (vault.metadata?.imageFocus ?? "top") === focus;
              return (
                <button
                  key={focus}
                  type="button"
                  onClick={() => handleSetHeroFocus(focus)}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase transition",
                    active
                      ? "bg-amber-400 text-zinc-950"
                      : "text-zinc-300 hover:text-white"
                  )}
                >
                  {focus === "top"
                    ? "Face Top"
                    : focus === "center"
                      ? "Center"
                      : "Fit"}
                </button>
              );
            })}
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent" />
          <div className="absolute bottom-5 left-6 right-6 flex items-end gap-4">
            {hasSeparateCrest && (
              <img
                src={vault.imageUrl}
                alt={vault.name}
                className="h-16 w-16 shrink-0 rounded-2xl border border-white/25 bg-black/75 object-contain p-2 shadow-xl backdrop-blur sm:h-20 sm:w-20"
              />
            )}
            <div>
              <span
                className={cn(
                  "inline-block rounded-full border px-3 py-0.5 text-[11px] font-bold backdrop-blur",
                  meta.badgeClass
                )}
              >
                {meta.label} · {vault.entityType}
              </span>
              <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {vault.name}
              </h1>
              <p className="mt-1 max-w-2xl text-sm text-zinc-200">
                {vault.tagline}
              </p>
            </div>
          </div>
        </div>

        {vault.metadata?.keyStats && vault.metadata.keyStats.length > 0 && (
          <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-hairline)] p-5 sm:grid-cols-4">
            {vault.metadata.keyStats.map((stat) => (
              <div
                key={stat.label}
                className="surface-elevated rounded-2xl p-3.5"
              >
                <p className="text-[11px] text-[var(--text-muted)]">
                  {stat.label}
                </p>
                <p className="mt-1 text-sm font-bold text-[var(--text-primary)]">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Edit Drawer */}
      {editing && (
        <form
          onSubmit={handleSaveEdit}
          className="surface-card space-y-4 rounded-3xl p-6"
        >
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Customize Profile &amp; Nivriti
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="Tagline"
              className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={nivritiStatus}
              onChange={(e) => setNivritiStatus(e.target.value)}
              placeholder="Nivriti / Status"
              className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
          </div>
          <textarea
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <textarea
            rows={2}
            value={nivritiNotes}
            onChange={(e) => setNivritiNotes(e.target.value)}
            className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <ImageUploader
              value={imageUrl}
              onChange={setImageUrl}
              label="Upload Portrait / Crest"
            />
            <ImageUploader
              value={coverUrl}
              onChange={setCoverUrl}
              label="Upload Cover Banner"
            />
          </div>
          <input
            type="text"
            value={newsQuery}
            onChange={(e) => setNewsQuery(e.target.value)}
            placeholder="RSS news query"
            className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Save Changes
          </button>
        </form>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: "Full View", icon: BookOpen },
          { id: "gallery", label: `HD Gallery (${gallery.length})`, icon: Images },
          { id: "history", label: "History & Nivriti", icon: Shield },
          { id: "order", label: `Chronological Order (${timeline.length})`, icon: Clock },
          { id: "news", label: `Latest News (${initialNews.length})`, icon: Newspaper },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() =>
                setActiveTab(
                  tab.id as "all" | "gallery" | "history" | "order" | "news"
                )
              }
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                activeTab === tab.id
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

      {/* HD Photo Gallery Section */}
      {(activeTab === "all" || activeTab === "gallery") && (
        <section className="surface-card rounded-3xl p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Images className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Real HD Photo Gallery
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setWebSearchOpen(true)}
              className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-amber-400 hover:border-amber-400/50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add More HD Photos from Web
            </button>
          </div>

          {gallery.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              No HD photos yet. Click &ldquo;Add More HD Photos from Web&rdquo; to
              pull real photos instantly.
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {gallery.map((photo, idx) => (
                <button
                  key={photo.url}
                  type="button"
                  onClick={() => setLightboxIdx(idx)}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-black/30 text-left"
                >
                  <img
                    src={photo.url}
                    alt={photo.caption || vault.name}
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 transition group-hover:opacity-100" />
                  {photo.caption && (
                    <span className="absolute bottom-2 left-2 right-2 line-clamp-2 text-[10px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                      {photo.caption}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Main Content Layout */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div
          className={cn(
            "min-w-0 space-y-6",
            activeTab === "news" || activeTab === "gallery"
              ? "hidden"
              : activeTab === "all"
                ? "lg:col-span-8"
                : "lg:col-span-12"
          )}
        >
          {(activeTab === "all" || activeTab === "history") && (
            <>
              <section className="surface-card rounded-3xl p-6">
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  History &amp; Overview
                </h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {vault.summary}
                </p>
              </section>

              <section className="rounded-3xl border border-emerald-500/30 bg-emerald-500/[0.08] p-6">
                <div className="flex items-center gap-2 text-emerald-400">
                  <Shield className="h-4 w-4" />
                  <h2 className="text-base font-bold">
                    Nivriti — Status, Retirement &amp; Legacy
                  </h2>
                </div>
                <p className="mt-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                  {vault.nivritiStatus}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]">
                  {vault.nivritiNotes || "No Nivriti notes recorded yet."}
                </p>
              </section>

              {vault.category === "local" && (
                <LocalSpotsWidget initialSpots={initialSpots} />
              )}

              {/* Interactive Filmography / Must-Follow Checklist */}
              <section className="surface-card rounded-3xl p-6">
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      {vault.category === "tollywood"
                        ? "Filmography & Releases Checklist"
                        : "Must-Follow & Checklist"}
                    </h2>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Track iconic classics, upcoming releases, or goals for{" "}
                      {vault.name}.
                    </p>
                  </div>
                  <span className="surface-elevated rounded-full px-2.5 py-1 text-[11px] font-bold text-amber-400">
                    {checklist.filter((c) => c.startsWith("[x]")).length} /{" "}
                    {checklist.length}
                  </span>
                </div>

                <form
                  onSubmit={handleAddWatchItem}
                  className="mb-4 flex gap-2"
                >
                  <input
                    type="text"
                    value={newWatchItem}
                    onChange={(e) => setNewWatchItem(e.target.value)}
                    placeholder={
                      vault.category === "tollywood"
                        ? "Add film or release (e.g. They Call Him OG)..."
                        : "Add item to track..."
                    }
                    className="surface-elevated flex-1 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={saving || !newWatchItem.trim()}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add
                  </button>
                </form>

                {checklist.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    No checklist items yet. Add one above to track what matters
                    most in this vault.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {checklist.map((raw, idx) => {
                      const checked = raw.startsWith("[x]");
                      const label = raw.replace(/^\[(x| )\]\s*/i, "");
                      return (
                        <div
                          key={`${idx}-${label}`}
                          className="surface-elevated flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5"
                        >
                          <button
                            type="button"
                            onClick={() => handleToggleWatchItem(idx)}
                            className="flex flex-1 items-center gap-2.5 text-left"
                          >
                            <span
                              className={cn(
                                "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                                checked
                                  ? "border-emerald-400 bg-emerald-400 text-zinc-950"
                                  : "border-[var(--border-hairline)]"
                              )}
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                            <span
                              className={cn(
                                "text-xs font-medium",
                                checked
                                  ? "text-[var(--text-muted)] line-through"
                                  : "text-[var(--text-primary)]"
                              )}
                            >
                              {label}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveWatchItem(idx)}
                            aria-label="Remove checklist item"
                            className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {(activeTab === "all" || activeTab === "order") && (
            <section className="surface-card rounded-3xl p-6">
              <div className="mb-5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-400" />
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Chronological Order &amp; Milestones
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setAddingMilestone(!addingMilestone)}
                  className="surface-elevated inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-amber-400"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Milestone
                </button>
              </div>

              {addingMilestone && (
                <form
                  onSubmit={handleAddMilestone}
                  className="surface-elevated mb-6 space-y-3 rounded-2xl p-4"
                >
                  <div className="grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      required
                      value={eraOrYear}
                      onChange={(e) => setEraOrYear(e.target.value)}
                      placeholder="Year/Era (e.g. 2025)"
                      className="surface-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                    />
                    <input
                      type="text"
                      required
                      value={mTitle}
                      onChange={(e) => setMTitle(e.target.value)}
                      placeholder="Milestone title"
                      className="surface-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] sm:col-span-2"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={mDesc}
                    onChange={(e) => setMDesc(e.target.value)}
                    placeholder="Details..."
                    className="surface-card w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                  <div className="flex items-center justify-between">
                    <select
                      value={mType}
                      onChange={(e) => setMType(e.target.value)}
                      className="surface-card rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)]"
                    >
                      <option value="milestone">Milestone</option>
                      <option value="debut">Debut</option>
                      <option value="era">Era</option>
                      <option value="trophy">Trophy</option>
                      <option value="record">Record</option>
                      <option value="movie">Movie</option>
                      <option value="nivriti">Nivriti / Retirement</option>
                    </select>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-bold text-zinc-950"
                    >
                      Add
                    </button>
                  </div>
                </form>
              )}

              <div className="relative space-y-6 border-l border-[var(--border-hairline)] pl-6">
                {timeline.map((ev, index) => (
                  <div key={ev.id} className="group relative">
                    <span className="absolute -left-[29px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border border-amber-400 bg-[var(--bg-card)]">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                    </span>

                    {editingMilestoneId === ev.id ? (
                      <form
                        onSubmit={handleUpdateMilestone}
                        className="surface-elevated space-y-3 rounded-2xl p-4"
                      >
                        <div className="grid gap-3 sm:grid-cols-3">
                          <input
                            type="text"
                            required
                            value={editEra}
                            onChange={(e) => setEditEra(e.target.value)}
                            placeholder="Year/Era"
                            className="surface-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                          />
                          <input
                            type="text"
                            required
                            value={editMTitle}
                            onChange={(e) => setEditMTitle(e.target.value)}
                            placeholder="Milestone title"
                            className="surface-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] sm:col-span-2"
                          />
                        </div>
                        <textarea
                          rows={2}
                          value={editMDesc}
                          onChange={(e) => setEditMDesc(e.target.value)}
                          placeholder="Details..."
                          className="surface-card w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <select
                            value={editMType}
                            onChange={(e) => setEditMType(e.target.value)}
                            className="surface-card rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)]"
                          >
                            <option value="milestone">Milestone</option>
                            <option value="debut">Debut</option>
                            <option value="era">Era</option>
                            <option value="trophy">Trophy</option>
                            <option value="record">Record</option>
                            <option value="movie">Movie</option>
                            <option value="nivriti">Nivriti / Retirement</option>
                          </select>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMilestoneId(null)}
                              className="surface-card rounded-xl px-3 py-1.5 text-xs text-[var(--text-secondary)]"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={saving}
                              className="rounded-xl bg-amber-400 px-4 py-1.5 text-xs font-bold text-zinc-950"
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </form>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
                              #{index + 1} · {ev.eraOrYear}
                            </span>
                            <span className="surface-elevated rounded-full px-2 py-0.5 text-[10px] uppercase text-[var(--text-muted)]">
                              {ev.milestoneType}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 opacity-80 transition group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => handleMoveMilestone(ev.id, "up")}
                              disabled={saving || index === 0}
                              aria-label="Move milestone earlier"
                              className="surface-elevated rounded-lg p-1.5 text-[var(--text-muted)] hover:text-amber-400 disabled:opacity-30"
                            >
                              <ArrowUp className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveMilestone(ev.id, "down")}
                              disabled={saving || index === timeline.length - 1}
                              aria-label="Move milestone later"
                              className="surface-elevated rounded-lg p-1.5 text-[var(--text-muted)] hover:text-amber-400 disabled:opacity-30"
                            >
                              <ArrowDown className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => startEditMilestone(ev)}
                              aria-label="Edit milestone"
                              className="surface-elevated rounded-lg p-1.5 text-[var(--text-muted)] hover:text-amber-400"
                            >
                              <Edit3 className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMilestone(ev.id)}
                              disabled={saving}
                              aria-label="Delete milestone"
                              className="surface-elevated rounded-lg p-1.5 text-[var(--text-muted)] hover:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                        <h3 className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">
                          {ev.title}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {ev.description}
                        </p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {(activeTab === "all" || activeTab === "news") && (
          <aside
            className={cn(
              "min-w-0 space-y-4",
              activeTab === "news" ? "lg:col-span-12" : "lg:col-span-4"
            )}
          >
            <div className="surface-card rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Latest Headlines
                </h2>
                <Link
                  href="/pulse"
                  className="text-[11px] font-semibold text-amber-400 hover:underline"
                >
                  Open Pulse
                </Link>
              </div>

              {initialNews.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No cached news yet. Click Refresh Pulse to pull live news.
                </p>
              ) : (
                <div
                  className={cn(
                    "grid gap-3",
                    activeTab === "news"
                      ? "sm:grid-cols-2 lg:grid-cols-3"
                      : "grid-cols-1"
                  )}
                >
                  {initialNews.map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="surface-elevated block rounded-2xl p-3.5 transition hover:border-amber-400/40"
                    >
                      <p className="line-clamp-2 text-xs font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                        <span>{item.source}</span>
                        <span className="inline-flex items-center gap-1">
                          {formatRelativeDate(item.publishedAt)}
                          <ExternalLink className="h-2.5 w-2.5" />
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Full-Screen HD Lightbox */}
      {lightboxIdx !== null && gallery[lightboxIdx] && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-xl"
          onClick={() => setLightboxIdx(null)}
        >
          <div
            className="relative flex w-full max-w-5xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex w-full items-center justify-between text-xs text-zinc-300">
              <span>
                {lightboxIdx + 1} / {gallery.length} · {vault.name}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSetAvatar(gallery[lightboxIdx].url)}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-400 px-3 py-1 text-[11px] font-bold text-zinc-950"
                >
                  Set as Avatar
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleAddToGallery(
                      gallery[lightboxIdx].url,
                      gallery[lightboxIdx].caption ?? "",
                      true
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-bold text-zinc-950"
                >
                  <Star className="h-3 w-3" /> Set as Cover
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleRemoveFromGallery(gallery[lightboxIdx].url)
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-3 py-1 text-[11px] font-semibold text-rose-300"
                >
                  <Trash2 className="h-3 w-3" /> Remove
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  className="rounded-full bg-white/10 p-1.5 text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="relative flex max-h-[75vh] w-full items-center justify-center overflow-hidden rounded-3xl border border-white/10 bg-black">
              <img
                src={gallery[lightboxIdx].url}
                alt={gallery[lightboxIdx].caption || vault.name}
                className="max-h-[75vh] w-auto object-contain"
              />
              {gallery.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx(
                        (lightboxIdx - 1 + gallery.length) % gallery.length
                      )
                    }
                    className="absolute left-3 rounded-full bg-black/60 p-2 text-white hover:bg-black"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((lightboxIdx + 1) % gallery.length)
                    }
                    className="absolute right-3 rounded-full bg-black/60 p-2 text-white hover:bg-black"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {gallery[lightboxIdx].caption && (
              <p className="mt-3 max-w-2xl text-center text-xs text-zinc-300">
                {gallery[lightboxIdx].caption}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Search Internet HD Photos Modal */}
      {webSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setWebSearchOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-3xl overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Find Real HD Photos (Wikipedia, Openverse &amp; Google Images)
              </h2>
              <button
                type="button"
                onClick={() => setWebSearchOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSearchWebImages} className="mb-3 flex gap-2">
              <input
                type="text"
                value={webQuery}
                onChange={(e) => setWebQuery(e.target.value)}
                placeholder="Search e.g. Rohit Sharma, Wankhede Stadium, Kakinada..."
                className="surface-elevated flex-1 rounded-2xl px-4 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={searchingWeb}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950"
              >
                {searchingWeb ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
                Search HD
              </button>
            </form>

            {/* Direct Google Images & Wikimedia Launchers + Paste Any Image URL */}
            <div className="surface-elevated mb-5 space-y-3 rounded-2xl p-3.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Want even more HD shots? Open directly &amp; paste any image URL:
                </span>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(webQuery || vault.name)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-500/20 px-3 py-1 font-bold text-sky-300 hover:bg-sky-500/30"
                  >
                    Google Images <ExternalLink className="h-3 w-3" />
                  </a>
                  <a
                    href={`https://commons.wikimedia.org/w/index.php?search=${encodeURIComponent(webQuery || vault.name)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl bg-emerald-500/20 px-3 py-1 font-bold text-emerald-300 hover:bg-emerald-500/30"
                  >
                    Wikimedia Commons <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="url"
                  value={pasteImageUrl}
                  onChange={(e) => setPasteImageUrl(e.target.value)}
                  placeholder="Paste any HD image URL (https://...)"
                  className="surface-card flex-1 rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <input
                  type="text"
                  value={pasteCaption}
                  onChange={(e) => setPasteCaption(e.target.value)}
                  placeholder="Caption (optional)"
                  className="surface-card w-40 rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!pasteImageUrl.trim()) return;
                    handleAddToGallery(
                      pasteImageUrl.trim(),
                      pasteCaption.trim() || vault.name,
                      false,
                      false
                    );
                    setPasteImageUrl("");
                    setPasteCaption("");
                  }}
                  className="rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950"
                >
                  + Add URL
                </button>
              </div>
            </div>

            {webResults.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {webResults.map((item) => (
                  <div
                    key={item.url}
                    className="surface-elevated overflow-hidden rounded-2xl"
                  >
                    <img
                      src={item.url}
                      alt={item.caption}
                      className="h-36 w-full object-cover object-top"
                    />
                    <div className="space-y-2 p-3">
                      <p className="text-[10px] font-bold uppercase text-amber-400">
                        {item.source}
                      </p>
                      <p className="line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                        {item.caption}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            handleAddToGallery(item.url, item.caption, false)
                          }
                          className="flex-1 rounded-xl bg-amber-400 py-1.5 text-[11px] font-bold text-zinc-950"
                        >
                          + Gallery
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleAddToGallery(item.url, item.caption, true)
                          }
                          className="surface-card rounded-xl px-2 py-1.5 text-[10px] font-semibold text-[var(--text-primary)]"
                        >
                          Cover
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleAddToGallery(item.url, item.caption, false, true)
                          }
                          className="surface-card rounded-xl px-2 py-1.5 text-[10px] font-semibold text-emerald-400"
                        >
                          Avatar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
