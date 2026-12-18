"use client";

import { useState } from "react";
import Link from "next/link";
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
  CalendarRange,
  BookmarkPlus,
  Briefcase,
  FolderGit2,
  Globe,
  Code2,
  Star,
  ExternalLink,
  Pencil,
  Layers,
  Copy,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { ImageUploader } from "@/components/image-uploader";
import { MarkdownView } from "@/components/markdown-view";
import type {
  PortfolioAppItem,
  PortfolioProfile,
} from "@/db/schema";
import type { GithubShowcaseData } from "@/lib/portfolio";

type WeeklyReviewData = {
  headline: string;
  stats: {
    window: string;
    habitsCompleted: number;
    activeHabitsCount: number;
    postsCreated: number;
    journeysLogged: number;
    jobsTracked: number;
  };
  summaryMarkdown: string;
  mode: "ai-synthesized" | "local-synthesis";
  savedPostId: string | null;
};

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
  initialPortfolio,
  initialGithub = null,
  displayName = "Karthik",
}: {
  initialEntries: JourneyEntry[];
  initialPortfolio: PortfolioProfile;
  initialGithub?: GithubShowcaseData | null;
  displayName?: string;
}) {
  const [sectionTab, setSectionTab] = useState<"portfolio" | "timeline">(
    "portfolio"
  );
  const [entries, setEntries] = useState<JourneyEntry[]>(initialEntries);
  const [portfolio, setPortfolio] =
    useState<PortfolioProfile>(initialPortfolio);
  const [github, setGithub] = useState<GithubShowcaseData | null>(
    initialGithub
  );

  // Journey filters & Weekly Review
  const [chapterFilter, setChapterFilter] = useState<"all" | "latest" | "past">(
    "all"
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [generatingReview, setGeneratingReview] = useState(false);
  const [savingReviewPost, setSavingReviewPost] = useState(false);
  const [weeklyReview, setWeeklyReview] = useState<WeeklyReviewData | null>(
    null
  );

  // Add Milestone Form
  const [title, setTitle] = useState("");
  const [chapter, setChapter] = useState<"latest" | "past">("latest");
  const [category, setCategory] = useState("tech");
  const [dateLabel, setDateLabel] = useState("Dec 2026");
  const [summary, setSummary] = useState("");
  const [details, setDetails] = useState("");
  const [highlightsText, setHighlightsText] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [imageUrl, setImageUrl] = useState("");

  // Portfolio Edit Modal
  const [editPortfolioOpen, setEditPortfolioOpen] = useState(false);
  const [savingPortfolio, setSavingPortfolio] = useState(false);
  const [syncingGithub, setSyncingGithub] = useState(false);
  const [pfHeadline, setPfHeadline] = useState(initialPortfolio.headline);
  const [pfBio, setPfBio] = useState(initialPortfolio.bio);
  const [pfLocation, setPfLocation] = useState(initialPortfolio.location);
  const [pfGithub, setPfGithub] = useState(initialPortfolio.githubUsername);
  const [pfLinkedin, setPfLinkedin] = useState(initialPortfolio.linkedinUrl);
  const [pfSkills, setPfSkills] = useState(initialPortfolio.skills.join(", "));
  const [pfPublic, setPfPublic] = useState(initialPortfolio.isPublicPortfolio);

  // Add App Modal
  const [addAppOpen, setAddAppOpen] = useState(false);
  const [appName, setAppName] = useState("");
  const [appDesc, setAppDesc] = useState("");
  const [appUrl, setAppUrl] = useState("");
  const [appGithubUrl, setAppGithubUrl] = useState("");
  const [appPlatform, setAppPlatform] = useState("Next.js / Mobile App");
  const [appStack, setAppStack] = useState("TypeScript, Next.js");
  const [appStatus, setAppStatus] = useState("Live");
  const [savingApp, setSavingApp] = useState(false);

  async function handleCreateMilestone(e: React.FormEvent) {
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
        toast.success("Journey milestone added!");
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

  async function handleSavePortfolio(e: React.FormEvent) {
    e.preventDefault();
    setSavingPortfolio(true);
    try {
      const skills = pfSkills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const res = await fetch("/api/portfolio", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: pfHeadline.trim(),
          bio: pfBio.trim(),
          location: pfLocation.trim(),
          githubUsername: pfGithub.trim().replace(/^@/, ""),
          linkedinUrl: pfLinkedin.trim(),
          skills,
          isPublicPortfolio: pfPublic,
        }),
      });
      const data = await res.json();
      if (res.ok && data.portfolio) {
        setPortfolio(data.portfolio);
        if (data.github !== undefined) setGithub(data.github);
        setEditPortfolioOpen(false);
        toast.success("Portfolio & social links updated!");
      } else {
        toast.error(data.error ?? "Failed to update portfolio");
      }
    } finally {
      setSavingPortfolio(false);
    }
  }

  async function handleRefreshGithub() {
    setSyncingGithub(true);
    try {
      const res = await fetch("/api/portfolio");
      const data = await res.json();
      if (res.ok && data.github) {
        setGithub(data.github);
        toast.success(
          `Synced ${data.github.repos.length} repositories from @${data.github.username}`
        );
      } else {
        toast.info("Could not fetch GitHub right now.");
      }
    } finally {
      setSyncingGithub(false);
    }
  }

  async function handleAddApp(e: React.FormEvent) {
    e.preventDefault();
    if (!appName.trim()) return;
    setSavingApp(true);
    try {
      const nextApp: PortfolioAppItem = {
        id: `app-${Date.now().toString(36)}`,
        name: appName.trim(),
        description: appDesc.trim(),
        url: appUrl.trim(),
        githubUrl: appGithubUrl.trim(),
        platform: appPlatform.trim() || "App / Web",
        stack: appStack
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        status: appStatus.trim() || "Live",
      };
      const nextApps = [nextApp, ...portfolio.apps];
      const res = await fetch("/api/portfolio", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apps: nextApps }),
      });
      const data = await res.json();
      if (res.ok && data.portfolio) {
        setPortfolio(data.portfolio);
        setAddAppOpen(false);
        setAppName("");
        setAppDesc("");
        setAppUrl("");
        setAppGithubUrl("");
        toast.success("App added to your Portfolio Showcase!");
      }
    } finally {
      setSavingApp(false);
    }
  }

  async function handleDeleteApp(appId: string) {
    const nextApps = portfolio.apps.filter((a) => a.id !== appId);
    const res = await fetch("/api/portfolio", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apps: nextApps }),
    });
    const data = await res.json();
    if (res.ok && data.portfolio) {
      setPortfolio(data.portfolio);
      toast.success("App removed.");
    }
  }

  async function handleGenerateWeeklyReview(saveAsPost = false) {
    if (saveAsPost) {
      setSavingReviewPost(true);
    } else {
      setGeneratingReview(true);
    }
    try {
      const res = await fetch("/api/weekly-review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ saveAsPost }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Failed to generate weekly review");
        return;
      }
      setWeeklyReview(data);
      if (saveAsPost && data.savedPostId) {
        toast.success("Weekly Reflection saved to Studio!");
      } else {
        toast.success("Weekly Review ready!");
      }
    } finally {
      setGeneratingReview(false);
      setSavingReviewPost(false);
    }
  }

  const latestCount = entries.filter((e) => e.chapter === "latest").length;
  const pastCount = entries.filter((e) => e.chapter === "past").length;

  const filtered =
    chapterFilter === "all"
      ? entries
      : entries.filter((e) => e.chapter === chapterFilter);

  return (
    <div className="min-w-0 space-y-6">
      {/* Header Banner */}
      <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-4 sm:flex-row sm:items-center sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Identity · Apps · Chronicle
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
            Portfolio &amp;{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              Journey
            </span>
          </h1>
          <p className="mt-1 text-xs text-[var(--text-secondary)] sm:text-sm">
            {displayName}&apos;s engineering profile, GitHub &amp; LinkedIn showcase,
            other apps, plus {entries.length} Past &amp; Latest milestones.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/portfolio"
            target="_blank"
            className="surface-elevated inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-sky-400"
          >
            <ExternalLink className="h-3.5 w-3.5" /> Public Portfolio
          </Link>
          <button
            type="button"
            onClick={() => setAddAppOpen(true)}
            className="surface-elevated inline-flex shrink-0 items-center gap-1.5 rounded-2xl px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Layers className="h-3.5 w-3.5 text-amber-400" /> Add App
          </button>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
          >
            <Plus className="h-4 w-4" />
            Add Milestone
          </button>
        </div>
      </div>

      {/* Clean Top View Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <button
            type="button"
            onClick={() => setSectionTab("portfolio")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition sm:px-4",
              sectionTab === "portfolio"
                ? "border-amber-400 bg-amber-400 text-zinc-950"
                : "surface-elevated text-[var(--text-secondary)]"
            )}
          >
            <Briefcase className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Portfolio ({portfolio.apps.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab("timeline")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold transition sm:px-4",
              sectionTab === "timeline"
                ? "border-amber-400 bg-amber-400 text-zinc-950"
                : "surface-elevated text-[var(--text-secondary)]"
            )}
          >
            <Route className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">Timeline ({entries.length})</span>
          </button>
        </div>

        {sectionTab === "timeline" && (
          <button
            type="button"
            onClick={() => handleGenerateWeeklyReview(false)}
            disabled={generatingReview}
            className="surface-elevated inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold text-emerald-400 disabled:opacity-60"
          >
            {generatingReview ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CalendarRange className="h-3.5 w-3.5" />
            )}
            AI Weekly Review
          </button>
        )}
      </div>

      {/* SECTION 1: FULL PORTFOLIO, GITHUB, LINKEDIN & OTHER APPS */}
      {sectionTab === "portfolio" && (
        <div className="space-y-6">
          {/* Owner Portfolio Bio + Links Card */}
          <section className="surface-card min-w-0 rounded-3xl p-4 sm:p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                <img
                  src={github?.avatarUrl || "https://karthikrasamsetti.github.io/me.png"}
                  alt={displayName}
                  className="h-14 w-14 shrink-0 rounded-2xl border border-amber-400/30 object-cover sm:h-16 sm:w-16"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                      {displayName}
                    </h2>
                    <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                      {portfolio.isPublicPortfolio ? "Public /portfolio ON" : "Private"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-semibold leading-snug text-amber-400">
                    {portfolio.headline}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {portfolio.bio}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setEditPortfolioOpen(true)}
                  className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Pencil className="h-3.5 w-3.5 text-amber-400" /> Edit Profile
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const url = `${window.location.origin}/portfolio`;
                    await navigator.clipboard?.writeText(url).catch(() => {});
                    toast.success("Public portfolio URL copied!");
                  }}
                  className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-400"
                >
                  <Copy className="h-3.5 w-3.5" /> Share Link
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {portfolio.githubUsername && (
                <a
                  href={`https://github.com/${portfolio.githubUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-amber-400/50"
                >
                  <FolderGit2 className="h-3.5 w-3.5 text-amber-400" />
                  github.com/{portfolio.githubUsername}
                  <ExternalLink className="h-3 w-3 text-[var(--text-muted)]" />
                </a>
              )}
              {portfolio.linkedinUrl && (
                <a
                  href={portfolio.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-sky-400 hover:border-sky-400/50"
                >
                  <Briefcase className="h-3.5 w-3.5" />
                  LinkedIn Profile
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {portfolio.resumeUrl && (
                <a
                  href={portfolio.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:border-emerald-400/50"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Resume PDF
                </a>
              )}
              <a
                href="https://karthikrasamsetti.github.io"
                target="_blank"
                rel="noopener noreferrer"
                className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-amber-400"
              >
                <Globe className="h-3.5 w-3.5" />
                karthikrasamsetti.github.io
              </a>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {portfolio.skills.map((skill) => (
                <span
                  key={skill}
                  className="surface-elevated rounded-full px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>

          {/* Other Apps & Product Development */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-amber-400" />
                <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                  My Apps &amp; Product Development
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAddAppOpen(true)}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-400/15 px-3 py-1.5 text-xs font-bold text-amber-400"
              >
                <Plus className="h-3.5 w-3.5" /> Add App
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {portfolio.apps.map((app) => (
                <div
                  key={app.id}
                  className="surface-card flex min-w-0 flex-col justify-between rounded-3xl p-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
                        {app.status}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleDeleteApp(app.id)}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                      {app.name}
                    </h3>
                    <p className="text-[11px] font-medium text-amber-400">
                      {app.platform}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {app.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1">
                      {app.stack.map((st) => (
                        <span
                          key={st}
                          className="surface-elevated rounded-full px-2 py-0.5 text-[10px] text-[var(--text-muted)]"
                        >
                          {st}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {app.url && (
                      <a
                        href={app.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950"
                      >
                        <Globe className="h-3 w-3" /> Open App
                      </a>
                    )}
                    {app.githubUrl && (
                      <a
                        href={app.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="surface-elevated inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                      >
                        <Code2 className="h-3 w-3" /> GitHub
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Live GitHub Repositories */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-sky-400" />
                <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                  GitHub Repositories
                  {github ? ` (@${github.username})` : ""}
                </h2>
              </div>
              <button
                type="button"
                disabled={syncingGithub}
                onClick={handleRefreshGithub}
                className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-sky-400"
              >
                <RefreshCw
                  className={cn("h-3 w-3", syncingGithub && "animate-spin")}
                />
                Sync GitHub
              </button>
            </div>

            {github && github.repos.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {github.repos.map((repo) => (
                  <a
                    key={repo.id}
                    href={repo.htmlUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="surface-card card-interactive flex min-w-0 flex-col justify-between rounded-2xl p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                          {repo.name}
                        </p>
                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-amber-400">
                          <Star className="h-3 w-3" /> {repo.stars}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-secondary)]">
                        {repo.description || "Engineering repository"}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                      <span>{repo.language}</span>
                      <span className="text-sky-400">View Repo →</span>
                    </div>
                  </a>
                ))}
              </div>
            ) : (
              <div className="surface-card rounded-2xl p-5 text-xs text-[var(--text-secondary)]">
                Set your GitHub username in <strong>Edit Profile</strong> to sync live repositories.
              </div>
            )}
          </section>
        </div>
      )}

      {/* SECTION 2: MY JOURNEY TIMELINE + WEEKLY REVIEW */}
      {sectionTab === "timeline" && (
        <div className="space-y-6">
          {weeklyReview && (
            <div className="surface-card rounded-3xl border border-emerald-500/25 p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-400">
                      <Sparkles className="h-3 w-3" />
                      {weeklyReview.mode === "ai-synthesized"
                        ? "AI Weekly Reflection"
                        : "7-Day Synthesis"}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {weeklyReview.stats.window}
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-extrabold text-[var(--text-primary)]">
                    {weeklyReview.headline}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {weeklyReview.savedPostId ? (
                    <Link
                      href="/studio"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-400"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Saved in Studio
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleGenerateWeeklyReview(true)}
                      disabled={savingReviewPost}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950"
                    >
                      {savingReviewPost ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      Save to Studio
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setWeeklyReview(null)}
                    aria-label="Close weekly review"
                    className="surface-elevated rounded-xl p-1.5 text-[var(--text-muted)]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="surface-elevated rounded-2xl p-3">
                  <p className="text-[10px] uppercase text-[var(--text-muted)]">
                    Habits Logged
                  </p>
                  <p className="mt-1 text-lg font-bold text-emerald-400">
                    {weeklyReview.stats.habitsCompleted}
                  </p>
                </div>
                <div className="surface-elevated rounded-2xl p-3">
                  <p className="text-[10px] uppercase text-[var(--text-muted)]">
                    Studio Notes
                  </p>
                  <p className="mt-1 text-lg font-bold text-amber-400">
                    {weeklyReview.stats.postsCreated}
                  </p>
                </div>
                <div className="surface-elevated rounded-2xl p-3">
                  <p className="text-[10px] uppercase text-[var(--text-muted)]">
                    Journey Logs
                  </p>
                  <p className="mt-1 text-lg font-bold text-sky-400">
                    {weeklyReview.stats.journeysLogged}
                  </p>
                </div>
                <div className="surface-elevated rounded-2xl p-3">
                  <p className="text-[10px] uppercase text-[var(--text-muted)]">
                    Jobs Tracked
                  </p>
                  <p className="mt-1 text-lg font-bold text-[var(--text-primary)]">
                    {weeklyReview.stats.jobsTracked}
                  </p>
                </div>
              </div>

              <div className="surface-elevated mt-4 rounded-2xl p-4">
                <MarkdownView content={weeklyReview.summaryMarkdown} />
              </div>
            </div>
          )}

          {/* Chapter Filter Chips */}
          <div className="flex flex-wrap gap-2">
            {[
              { id: "all", label: `Full Timeline (${entries.length})`, icon: Route },
              { id: "latest", label: `Latest (${latestCount})`, icon: Rocket },
              { id: "past", label: `Past (${pastCount})`, icon: History },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() =>
                    setChapterFilter(t.id as "all" | "latest" | "past")
                  }
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-semibold transition",
                    chapterFilter === t.id
                      ? "border-amber-400 bg-amber-400 text-zinc-950"
                      : "surface-elevated text-[var(--text-secondary)]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="relative space-y-5 border-l border-[var(--border-hairline)] pl-5 sm:pl-6">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="surface-card card-interactive relative overflow-hidden rounded-3xl"
              >
                <span
                  className={cn(
                    "absolute -left-[27px] top-7 flex h-4 w-4 items-center justify-center rounded-full border bg-[var(--bg-canvas)] sm:-left-[31px]",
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
                  <div className="relative h-48 w-full overflow-hidden">
                    <img
                      src={entry.imageUrl}
                      alt={entry.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}

                <div className="p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-3 py-0.5 text-[11px] font-bold uppercase",
                          entry.chapter === "latest"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-sky-500/15 text-sky-400"
                        )}
                      >
                        {entry.chapter}
                      </span>
                      <span className="surface-elevated rounded-full px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]">
                        {entry.dateLabel}
                      </span>
                      <span className="text-[11px] capitalize text-[var(--text-muted)]">
                        {entry.category}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDelete(entry.id)}
                      className="rounded-xl p-1.5 text-[var(--text-muted)] hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)] sm:text-xl">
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
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal 1: Add Journey Milestone (Mobile Bottom-Sheet Safe) */}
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
              <div className="flex items-center gap-2">
                <Route className="h-4 w-4 text-emerald-400" />
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Add Journey Milestone
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMilestone} className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What did you build, achieve, or experience?"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={chapter}
                  onChange={(e) =>
                    setChapter(e.target.value as "latest" | "past")
                  }
                  className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="latest">Latest Journey</option>
                  <option value="past">Past Journey</option>
                </select>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                >
                  <option value="tech">Tech / Project</option>
                  <option value="career">Career</option>
                  <option value="achievement">Achievement</option>
                  <option value="learning">Learning</option>
                  <option value="life">Personal Life</option>
                  <option value="travel">Travel</option>
                </select>
                <input
                  type="text"
                  value={dateLabel}
                  onChange={(e) => setDateLabel(e.target.value)}
                  placeholder="e.g. Dec 2026"
                  className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <textarea
                rows={2}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summary..."
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Full story / notes (optional)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <textarea
                rows={2}
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
                placeholder="Highlights (one per line)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
                placeholder="Tags (comma-separated)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <ImageUploader value={imageUrl} onChange={setImageUrl} />
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-bold text-zinc-950"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save to My Journey
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal 2: Edit Portfolio & LinkedIn/GitHub Links */}
      {editPortfolioOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setEditPortfolioOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Edit Portfolio, LinkedIn &amp; GitHub
              </h2>
              <button
                type="button"
                onClick={() => setEditPortfolioOpen(false)}
                className="rounded-xl p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSavePortfolio} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Headline
                </label>
                <input
                  type="text"
                  value={pfHeadline}
                  onChange={(e) => setPfHeadline(e.target.value)}
                  className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  About / Bio
                </label>
                <textarea
                  rows={3}
                  value={pfBio}
                  onChange={(e) => setPfBio(e.target.value)}
                  className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    GitHub Username
                  </label>
                  <input
                    type="text"
                    value={pfGithub}
                    onChange={(e) => setPfGithub(e.target.value)}
                    placeholder="karthikrasamsetti"
                    className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                    Location
                  </label>
                  <input
                    type="text"
                    value={pfLocation}
                    onChange={(e) => setPfLocation(e.target.value)}
                    className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  LinkedIn URL
                </label>
                <input
                  type="url"
                  value={pfLinkedin}
                  onChange={(e) => setPfLinkedin(e.target.value)}
                  placeholder="https://www.linkedin.com/in/..."
                  className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-[var(--text-secondary)]">
                  Skills (comma-separated)
                </label>
                <input
                  type="text"
                  value={pfSkills}
                  onChange={(e) => setPfSkills(e.target.value)}
                  className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <label className="surface-elevated flex cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-xs">
                <span className="text-[var(--text-primary)]">
                  Public Portfolio Page (/portfolio)
                </span>
                <input
                  type="checkbox"
                  checked={pfPublic}
                  onChange={(e) => setPfPublic(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
              </label>
              <button
                type="submit"
                disabled={savingPortfolio}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-bold text-zinc-950"
              >
                {savingPortfolio && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Portfolio
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal 3: Add Other App / Project */}
      {addAppOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setAddAppOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Add App / Development Project
              </h2>
              <button
                type="button"
                onClick={() => setAddAppOpen(false)}
                className="rounded-xl p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleAddApp} className="space-y-3">
              <input
                type="text"
                required
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                placeholder="App Name (e.g. Android Habit Helper / QA Runner)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <textarea
                rows={3}
                required
                value={appDesc}
                onChange={(e) => setAppDesc(e.target.value)}
                placeholder="What does this app do and what problem does it solve?"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  value={appPlatform}
                  onChange={(e) => setAppPlatform(e.target.value)}
                  placeholder="Platform (Android / Web / CLI)"
                  className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                />
                <input
                  type="text"
                  value={appStatus}
                  onChange={(e) => setAppStatus(e.target.value)}
                  placeholder="Status (Live / Beta / Open Source)"
                  className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
                />
              </div>
              <input
                type="url"
                value={appUrl}
                onChange={(e) => setAppUrl(e.target.value)}
                placeholder="Live App URL (https://...)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="url"
                value={appGithubUrl}
                onChange={(e) => setAppGithubUrl(e.target.value)}
                placeholder="GitHub Repo URL (https://github.com/...)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={appStack}
                onChange={(e) => setAppStack(e.target.value)}
                placeholder="Tech Stack (comma-separated)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={savingApp}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-bold text-zinc-950"
              >
                {savingApp && <Loader2 className="h-4 w-4 animate-spin" />}
                Add to Portfolio
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
