"use client";

import { useEffect, useState } from "react";
import {
  Briefcase,
  RefreshCw,
  ExternalLink,
  Search,
  MapPin,
  Plus,
  X,
  Loader2,
  Bookmark,
  CheckCircle2,
  Trash2,
  Sparkles,
  FileText,
  Save,
  LayoutGrid,
  List,
  Brain,
} from "lucide-react";
import { toast } from "sonner";
import { cn, formatRelativeDate } from "@/lib/utils";
import { QaFlashcardDrill } from "@/components/qa-flashcard-drill";

type JobListing = {
  id: string;
  title: string;
  company: string;
  location: string;
  jobType: string;
  category: string;
  salary: string;
  url: string;
  source: string;
  tags: string[];
  status: string;
  notes: string;
  publishedAt: string | Date;
};

const STATUS_TABS = ["all", "new", "saved", "applied", "interview"] as const;

export function JobsClient({ initialJobs }: { initialJobs: JobListing[] }) {
  const [jobs, setJobs] = useState<JobListing[]>(initialJobs);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [boardView, setBoardView] = useState<"list" | "board">("list");
  const [drillOpen, setDrillOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [syncing, setSyncing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [location, setLocation] = useState("Hyderabad / Remote");
  const [url, setUrl] = useState("");
  const [salary, setSalary] = useState("");
  const [notes, setNotes] = useState("");

  // Job Fit & Interview Prep Coach
  const [skillsInput, setSkillsInput] = useState(
    "QA Automation (4+ yrs), Playwright, Selenium, Cypress, Performance Testing (JMeter, k6), API Testing, AI in QA, LLM Evals, TypeScript, CI/CD"
  );
  const [expandedPrepId, setExpandedPrepId] = useState<string | null>(null);
  const [prepDrafts, setPrepDrafts] = useState<Record<string, string>>({});
  const [savingNotesId, setSavingNotesId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = window.localStorage.getItem("pu_qa_skills");
        if (saved) setSkillsInput(saved);
      } catch {
        // ignore
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  function updateSkills(val: string) {
    setSkillsInput(val);
    try {
      window.localStorage.setItem("pu_qa_skills", val);
    } catch {
      // ignore
    }
  }

  async function handleSaveJobNotes(job: JobListing, nextNotes: string) {
    setSavingNotesId(job.id);
    try {
      const res = await fetch("/api/jobs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: job.id, notes: nextNotes }),
      });
      if (res.ok) {
        setJobs((prev) =>
          prev.map((j) => (j.id === job.id ? { ...j, notes: nextNotes } : j))
        );
        toast.success("Interview prep notes saved!");
      }
    } finally {
      setSavingNotesId(null);
    }
  }
  const [coachingJob, setCoachingJob] = useState<JobListing | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachResult, setCoachResult] = useState<{
    mode: string;
    coach: {
      matchScore: number;
      strengths: string[];
      gapsToReview: string[];
      interviewQuestions: string[];
      resumeBullets?: string[];
      pitchSummary: string;
    };
  } | null>(null);

  async function handleOpenCoach(job: JobListing) {
    setCoachingJob(job);
    setCoachResult(null);
    setCoachLoading(true);
    try {
      const res = await fetch("/api/jobs/coach", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: job.id, skills: skillsInput }),
      });
      if (res.ok) {
        setCoachResult(await res.json());
      }
    } finally {
      setCoachLoading(false);
    }
  }

  async function handleSyncJobs() {
    setSyncing(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync" }),
      });
      const data = await res.json();
      if (data.jobs) setJobs(data.jobs);
      toast.success(`Synced ${data.insertedCount ?? 0} fresh tech jobs!`);
    } catch {
      toast.error("Job sync failed");
    } finally {
      setSyncing(false);
    }
  }

  async function handleUpdateStatus(job: JobListing, nextStatus: string) {
    setJobs(jobs.map((j) => (j.id === job.id ? { ...j, status: nextStatus } : j)));
    await fetch("/api/jobs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: job.id, status: nextStatus }),
    });
    toast.success(`${job.title} marked as ${nextStatus}`);
  }

  async function handleCreateManual(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          company,
          location,
          url,
          salary,
          notes,
          category: "software",
        }),
      });
      const data = await res.json();
      if (data.job) {
        setJobs([data.job, ...jobs]);
        setModalOpen(false);
        setTitle("");
        setCompany("");
        setUrl("");
        setSalary("");
        setNotes("");
        toast.success("Job saved to your tracker!");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/jobs?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setJobs(jobs.filter((j) => j.id !== id));
    toast.success("Removed job");
  }

  const filtered = jobs.filter((j) => {
    if (j.status === "archived" && statusFilter !== "archived") return false;
    if (statusFilter !== "all" && j.status !== statusFilter) return false;
    if (categoryFilter !== "all" && j.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        j.title.toLowerCase().includes(q) ||
        j.company.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q) ||
        j.tags.some((t) => t.toLowerCase().includes(q))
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
            Twice-Daily Tech &amp; AI Radar (No AI Required)
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Software &amp; AI{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              Jobs Radar
            </span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Aggregates live Remote, Global, and India hiring feeds (Remotive,
            Arbeitnow, India Tech News) automatically twice a day—with your
            personal application tracker.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDrillOpen(true)}
            className="pressable surface-elevated inline-flex items-center gap-1.5 rounded-2xl border border-sky-400/30 px-4 py-2.5 text-xs font-semibold text-sky-400 hover:border-sky-400/60"
          >
            <Brain className="h-4 w-4" />
            QA Drill
          </button>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="pressable surface-elevated inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
          >
            <Plus className="h-4 w-4 text-amber-400" />
            Add Role
          </button>

          <button
            type="button"
            onClick={handleSyncJobs}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
          >
            <RefreshCw className={cn("h-4 w-4", syncing && "animate-spin")} />
            {syncing ? "Syncing Jobs..." : "Sync Latest Jobs"}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter React, Next.js, AI, Hyderabad, Remote..."
            className="surface-card w-full rounded-2xl py-2.5 pl-10 pr-4 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["all", "qa", "performance", "ai", "india", "remote", "software"].map(
            (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] font-semibold capitalize transition",
                categoryFilter === cat
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "surface-elevated text-[var(--text-secondary)]"
              )}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Status Pipeline Tabs + List / Board View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => {
            const count =
              tab === "all"
                ? jobs.filter((j) => j.status !== "archived").length
                : jobs.filter((j) => j.status === tab).length;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  if (boardView === "board") setBoardView("list");
                }}
                className={cn(
                  "pressable shrink-0 rounded-full border px-4 py-1.5 text-xs font-semibold capitalize transition",
                  statusFilter === tab && boardView === "list"
                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                    : "surface-elevated text-[var(--text-secondary)]"
                )}
              >
                {tab} ({count})
              </button>
            );
          })}
        </div>

        <div className="surface-card flex shrink-0 items-center gap-1 rounded-xl p-1">
          <button
            type="button"
            onClick={() => setBoardView("list")}
            className={cn(
              "pressable inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
              boardView === "list"
                ? "bg-amber-400 text-zinc-950"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <List className="h-3.5 w-3.5" />
            List
          </button>
          <button
            type="button"
            onClick={() => setBoardView("board")}
            className={cn(
              "pressable inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
              boardView === "board"
                ? "bg-amber-400 text-zinc-950"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Pipeline
          </button>
        </div>
      </div>

      {boardView === "board" ? (
        <div className="grid gap-4 md:grid-cols-3">
          {(["saved", "applied", "interview"] as const).map((colStatus) => {
            const colJobs = jobs.filter(
              (j) =>
                j.status === colStatus &&
                (categoryFilter === "all" || j.category === categoryFilter) &&
                (!search.trim() ||
                  `${j.title} ${j.company} ${j.location}`
                    .toLowerCase()
                    .includes(search.toLowerCase()))
            );
            const colColor =
              colStatus === "interview"
                ? "text-sky-400 border-sky-400/30"
                : colStatus === "applied"
                  ? "text-emerald-400 border-emerald-400/30"
                  : "text-amber-400 border-amber-400/30";

            return (
              <div
                key={colStatus}
                className={cn(
                  "surface-card flex flex-col gap-3 rounded-3xl border p-4",
                  colColor.split(" ")[1]
                )}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={cn(
                      "text-xs font-extrabold uppercase tracking-wider",
                      colColor.split(" ")[0]
                    )}
                  >
                    {colStatus} ({colJobs.length})
                  </span>
                </div>
                {colJobs.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[var(--border-hairline)] p-4 text-center text-[11px] text-[var(--text-muted)]">
                    Move jobs to {colStatus} from the List view.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {colJobs.map((job) => (
                      <div
                        key={job.id}
                        className="surface-elevated space-y-2 rounded-2xl p-3.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="line-clamp-2 text-xs font-bold text-[var(--text-primary)]">
                              {job.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                              {job.company} · {job.location}
                            </p>
                          </div>
                          <a
                            href={job.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 text-amber-400"
                            title="Open listing"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {(["saved", "applied", "interview"] as const)
                            .filter((nextStatus) => nextStatus !== colStatus)
                            .map((nextStatus) => (
                              <button
                                key={nextStatus}
                                type="button"
                                onClick={() => handleUpdateStatus(job, nextStatus)}
                                className="pressable rounded-lg bg-black/30 px-2 py-1 text-[10px] font-semibold capitalize text-[var(--text-secondary)] hover:text-amber-400"
                              >
                                → {nextStatus}
                              </button>
                            ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center">
          <Briefcase className="mx-auto mb-3 h-8 w-8 text-amber-400" />
          <p className="text-sm font-semibold text-[var(--text-primary)]">
            No matching jobs yet
          </p>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Click <strong>Sync Latest Jobs</strong> to pull fresh software, AI,
            and India engineering listings right now.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((job) => (
            <div
              key={job.id}
              className="surface-card card-interactive flex flex-col justify-between rounded-3xl p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                      {job.source} · {job.category}
                    </span>
                    <h2 className="mt-2 text-base font-bold text-[var(--text-primary)]">
                      {job.title}
                    </h2>
                    <p className="mt-0.5 text-xs font-semibold text-[var(--text-secondary)]">
                      {job.company}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(job.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-amber-400" />
                    {job.location}
                  </span>
                  <span>{job.jobType}</span>
                  {job.salary && (
                    <span className="font-semibold text-emerald-400">
                      {job.salary}
                    </span>
                  )}
                  <span>{formatRelativeDate(job.publishedAt)}</span>
                </div>

                {job.tags.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {job.tags.map((tag) => (
                      <span
                        key={tag}
                        className="surface-elevated rounded-lg px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(job, "saved")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold",
                      job.status === "saved"
                        ? "bg-amber-400 text-zinc-950"
                        : "surface-elevated text-[var(--text-secondary)]"
                    )}
                  >
                    <Bookmark className="h-3 w-3" /> Save
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(job, "applied")}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold",
                      job.status === "applied"
                        ? "bg-emerald-400 text-zinc-950"
                        : "surface-elevated text-[var(--text-secondary)]"
                    )}
                  >
                    <CheckCircle2 className="h-3 w-3" /> Applied
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateStatus(job, "interview")}
                    className={cn(
                      "rounded-xl px-2.5 py-1 text-[11px] font-semibold",
                      job.status === "interview"
                        ? "bg-sky-400 text-zinc-950"
                        : "surface-elevated text-[var(--text-secondary)]"
                    )}
                  >
                    Interview
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const nextOpen =
                        expandedPrepId === job.id ? null : job.id;
                      setExpandedPrepId(nextOpen);
                      if (nextOpen && prepDrafts[job.id] === undefined) {
                        setPrepDrafts((p) => ({
                          ...p,
                          [job.id]: job.notes || "",
                        }));
                      }
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold",
                      job.notes
                        ? "bg-emerald-500/15 text-emerald-400"
                        : "surface-elevated text-[var(--text-secondary)]"
                    )}
                  >
                    <FileText className="h-3 w-3" />
                    {job.notes ? "Prep Notes ✓" : "Prep"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenCoach(job)}
                    className="inline-flex items-center gap-1 rounded-xl bg-amber-400/15 px-2.5 py-1 text-[11px] font-bold text-amber-400 hover:bg-amber-400/25"
                  >
                    <Sparkles className="h-3 w-3" /> Fit &amp; Prep
                  </button>
                  <a
                    href={job.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 hover:underline"
                  >
                    Apply <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {expandedPrepId === job.id && (
                <div className="mt-3 space-y-2 border-t border-[var(--border-hairline)] pt-3">
                  <textarea
                    rows={3}
                    value={prepDrafts[job.id] ?? job.notes ?? ""}
                    onChange={(e) =>
                      setPrepDrafts((p) => ({ ...p, [job.id]: e.target.value }))
                    }
                    placeholder="Track interview rounds (OA / Tech 1 / Perf Design), recruiter details, follow-up dates, or prep topics..."
                    className="surface-elevated w-full rounded-xl p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={savingNotesId === job.id}
                      onClick={() =>
                        handleSaveJobNotes(
                          job,
                          prepDrafts[job.id] ?? job.notes ?? ""
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3 py-1.5 text-[11px] font-bold text-zinc-950 disabled:opacity-60"
                    >
                      {savingNotesId === job.id ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Save className="h-3 w-3" />
                      )}
                      Save Prep Notes
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Manual Job Modal */}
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
              <h2 className="text-base font-bold text-[var(--text-primary)]">
                Add Job Lead
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateManual} className="space-y-3">
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Role title (e.g. Senior Full-Stack AI Engineer)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="text"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                placeholder="Compensation (optional)"
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Referral or prep notes..."
                className="surface-elevated w-full rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <button
                type="submit"
                disabled={saving}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-2.5 text-xs font-bold text-zinc-950"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Role
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Job Fit & Interview Prep Coach Modal */}
      {coachingJob && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setCoachingJob(null)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase text-amber-400">
                  Job Fit &amp; Interview Prep Coach
                </p>
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  {coachingJob.title} · {coachingJob.company}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCoachingJob(null)}
                className="rounded-lg p-1 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mb-4 flex gap-2">
              <input
                type="text"
                value={skillsInput}
                onChange={(e) => updateSkills(e.target.value)}
                placeholder="Your core skills..."
                className="surface-elevated flex-1 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <button
                type="button"
                onClick={() => handleOpenCoach(coachingJob)}
                className="rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950"
              >
                Re-score
              </button>
            </div>

            {coachLoading ? (
              <div className="flex items-center justify-center gap-2 py-12 text-xs text-[var(--text-secondary)]">
                <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
                Analyzing role fit &amp; interview prep...
              </div>
            ) : coachResult ? (
              <div className="space-y-4 text-xs">
                <div className="surface-elevated flex items-center justify-between rounded-2xl p-4">
                  <span className="font-bold text-[var(--text-primary)]">
                    Estimated Fit Score ({coachResult.mode})
                  </span>
                  <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-sm font-extrabold text-emerald-400">
                    {coachResult.coach.matchScore}%
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="surface-elevated rounded-2xl p-4">
                    <p className="mb-2 font-bold text-emerald-400">Strengths</p>
                    <ul className="list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                      {coachResult.coach.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="surface-elevated rounded-2xl p-4">
                    <p className="mb-2 font-bold text-amber-400">
                      Focus Before Applying
                    </p>
                    <ul className="list-disc space-y-1 pl-4 text-[var(--text-secondary)]">
                      {coachResult.coach.gapsToReview.map((g, i) => (
                        <li key={i}>{g}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="surface-elevated rounded-2xl p-4">
                  <p className="mb-2 font-bold text-sky-400">
                    Likely Interview Questions
                  </p>
                  <ul className="list-disc space-y-1.5 pl-4 text-[var(--text-secondary)]">
                    {coachResult.coach.interviewQuestions.map((q, i) => (
                      <li key={i}>{q}</li>
                    ))}
                  </ul>
                </div>

                {coachResult.coach.resumeBullets &&
                  coachResult.coach.resumeBullets.length > 0 && (
                    <div className="surface-elevated rounded-2xl p-4">
                      <p className="mb-2 font-bold text-emerald-400">
                        Tailored Resume Highlights
                      </p>
                      <ul className="list-disc space-y-1.5 pl-4 text-[var(--text-secondary)]">
                        {coachResult.coach.resumeBullets.map((b, i) => (
                          <li key={i}>{b}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                <div className="surface-elevated rounded-2xl p-4">
                  <p className="mb-1.5 font-bold text-[var(--text-primary)]">
                    Quick Intro Pitch
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    {coachResult.coach.pitchSummary}
                  </p>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={async () => {
                      const summaryText = [
                        `Fit Score: ${coachResult.coach.matchScore}%`,
                        coachResult.coach.resumeBullets?.length
                          ? `Resume Highlights:\n- ${coachResult.coach.resumeBullets.join("\n- ")}`
                          : "",
                        `Interview Prep:\n- ${coachResult.coach.interviewQuestions.join("\n- ")}`,
                        `Pitch: ${coachResult.coach.pitchSummary}`,
                      ]
                        .filter(Boolean)
                        .join("\n\n");
                      const combinedNotes = coachingJob.notes
                        ? `${coachingJob.notes}\n\n---\n${summaryText}`
                        : summaryText;
                      setPrepDrafts((p) => ({
                        ...p,
                        [coachingJob.id]: combinedNotes,
                      }));
                      await handleSaveJobNotes(coachingJob, combinedNotes);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-4 py-2 text-xs font-bold text-zinc-950"
                  >
                    <Save className="h-3.5 w-3.5" />
                    Save Fit &amp; Prep to Job Notes
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
      <QaFlashcardDrill open={drillOpen} onClose={() => setDrillOpen(false)} />
    </div>
  );
}
