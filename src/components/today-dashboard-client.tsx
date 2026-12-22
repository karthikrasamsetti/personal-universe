"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Check,
  ChevronDown,
  ChevronUp,
  Flag,
  Plus,
  RotateCcw,
  Trash2,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type DailyTaskItem = {
  id: string;
  title: string;
  domain: string;
  priority: string;
  dueDate: string;
  note: string;
  completed: boolean;
  completedAt: string | null;
  createdAt: string;
};

export type WeekDaySummary = {
  date: string;
  label: string;
  completedCount: number;
  totalCount: number;
};

export type TodayInitialData = {
  todayKey: string;
  displayName: string;
  todayTasks: DailyTaskItem[];
  carryoverTasks: DailyTaskItem[];
  upcomingTasks: DailyTaskItem[];
  recentCompletedCount: number;
  officeDone7d: number;
  personalDone7d: number;
  weekDays: WeekDaySummary[];
  todayCheckin: {
    id: string;
    winNote: string;
    tomorrowFocus: string;
    confidence: number;
  };
  recentCheckins: Array<{
    id: string;
    winNote: string;
    confidence: number;
  }>;
  budget: {
    todaySpent: number;
    safeDaily: number;
    monthSpent: number;
    monthlyBudget: number;
  };
  habitSummary: {
    total: number;
    done: number;
  };
};

type ViewTab = "all" | "office" | "personal" | "done";

export function TodayDashboardClient({
  initialData,
}: {
  initialData: TodayInitialData;
}) {
  const [todayTasks, setTodayTasks] = useState<DailyTaskItem[]>(
    initialData.todayTasks
  );
  const [carryoverTasks, setCarryoverTasks] = useState<DailyTaskItem[]>(
    initialData.carryoverTasks
  );
  const [viewTab, setViewTab] = useState<ViewTab>("all");
  const [showCompleted, setShowCompleted] = useState(true);

  // Quick Add state
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState<"office" | "personal">("office");
  const [priority, setPriority] = useState<"normal" | "must">("normal");
  const [adding, setAdding] = useState(false);

  // End-of-day confidence reflection state
  const [winNote, setWinNote] = useState(initialData.todayCheckin.winNote);
  const [tomorrowFocus, setTomorrowFocus] = useState(
    initialData.todayCheckin.tomorrowFocus
  );
  const [confidence, setConfidence] = useState(
    initialData.todayCheckin.confidence
  );
  const [savingCheckin, setSavingCheckin] = useState(false);

  const formattedDate = new Date(
    `${initialData.todayKey}T00:00:00Z`
  ).toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

  const activeToday = todayTasks.filter((t) => !t.completed);
  const doneToday = todayTasks.filter((t) => t.completed);
  const officeActive = activeToday.filter((t) => t.domain === "office");
  const officeDone = doneToday.filter((t) => t.domain === "office");
  const personalActive = activeToday.filter((t) => t.domain === "personal");
  const personalDone = doneToday.filter((t) => t.domain === "personal");

  const totalCount = todayTasks.length;
  const doneCount = doneToday.length;
  const progressPct =
    totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  // Sort: Must Do first, then newest
  const sortTasks = (list: DailyTaskItem[]) =>
    [...list].sort((a, b) => {
      if (a.priority === "must" && b.priority !== "must") return -1;
      if (b.priority === "must" && a.priority !== "must") return 1;
      return b.createdAt.localeCompare(a.createdAt);
    });

  const visibleActive = sortTasks(
    viewTab === "office"
      ? officeActive
      : viewTab === "personal"
        ? personalActive
        : viewTab === "done"
          ? []
          : activeToday
  );

  const visibleDone =
    viewTab === "office"
      ? officeDone
      : viewTab === "personal"
        ? personalDone
        : doneToday;

  const maxWeekBar = Math.max(
    3,
    ...initialData.weekDays.map((d) => d.totalCount)
  );

  async function handleAddTask(e: React.FormEvent) {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    setAdding(true);
    try {
      const res = await fetch("/api/today", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: clean,
          domain,
          priority,
          dueDate: initialData.todayKey,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.task) {
        toast.error(data.error ?? "Could not add task");
        return;
      }
      setTodayTasks((prev) => [data.task, ...prev]);
      setTitle("");
      setPriority("normal");
      toast.success(
        domain === "office" ? "Added to Office" : "Added to Personal"
      );
    } finally {
      setAdding(false);
    }
  }

  async function handleToggleTask(task: DailyTaskItem, isCarryover = false) {
    const nextDone = !task.completed;
    const optimistic: DailyTaskItem = {
      ...task,
      completed: nextDone,
      completedAt: nextDone ? new Date().toISOString() : null,
      dueDate: isCarryover && nextDone ? initialData.todayKey : task.dueDate,
    };

    if (isCarryover) {
      setCarryoverTasks((prev) => prev.filter((t) => t.id !== task.id));
      if (nextDone) {
        setTodayTasks((prev) => [optimistic, ...prev]);
      }
    } else {
      setTodayTasks((prev) =>
        prev.map((t) => (t.id === task.id ? optimistic : t))
      );
    }

    const res = await fetch("/api/today", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: task.id,
        completed: nextDone,
        ...(isCarryover && nextDone ? { dueDate: initialData.todayKey } : {}),
      }),
    });

    if (!res.ok) {
      toast.error("Sync failed — please retry");
      return;
    }

    if (nextDone) {
      toast.success("Done! Logged to today's wins");
    }
  }

  async function handleMoveToToday(task: DailyTaskItem) {
    setCarryoverTasks((prev) => prev.filter((t) => t.id !== task.id));
    setTodayTasks((prev) => [
      { ...task, dueDate: initialData.todayKey },
      ...prev,
    ]);
    await fetch("/api/today", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, dueDate: initialData.todayKey }),
    });
    toast.success("Moved to Today");
  }

  async function handleMoveToTomorrow(task: DailyTaskItem) {
    const tomorrow = new Date(
      new Date(`${initialData.todayKey}T00:00:00Z`).getTime() + 86_400_000
    )
      .toISOString()
      .slice(0, 10);
    setTodayTasks((prev) => prev.filter((t) => t.id !== task.id));
    await fetch("/api/today", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: task.id, dueDate: tomorrow }),
    });
    toast.success("Scheduled for tomorrow");
  }

  async function handleDeleteTask(id: string, isCarryover = false) {
    if (isCarryover) {
      setCarryoverTasks((prev) => prev.filter((t) => t.id !== id));
    } else {
      setTodayTasks((prev) => prev.filter((t) => t.id !== id));
    }
    await fetch(`/api/today?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  }

  async function handleSaveCheckin(e: React.FormEvent) {
    e.preventDefault();
    setSavingCheckin(true);
    try {
      const res = await fetch("/api/today", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "checkin",
          winNote,
          tomorrowFocus,
          confidence,
        }),
      });
      if (res.ok) {
        toast.success("Daily check-in saved");
      } else {
        toast.error("Could not save check-in");
      }
    } finally {
      setSavingCheckin(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Calm Editorial Header */}
      <header className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[var(--text-muted)]">
              {formattedDate}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
              Good day, {initialData.displayName}
            </h1>
          </div>

          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-2xl font-bold text-[var(--text-primary)]">
              {doneCount}
              <span className="text-base font-medium text-[var(--text-muted)]">
                /{totalCount}
              </span>
            </span>
            <span className="text-xs text-[var(--text-muted)]">
              done today
            </span>
          </div>
        </div>

        {/* Single Hairline Progress Bar */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-elevated)]">
          <div
            className="h-full rounded-full bg-emerald-400 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Quiet 4-Stat Summary Row */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="surface-card rounded-xl px-3.5 py-3">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Office
            </p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[var(--text-primary)]">
              {officeDone.length}/{officeActive.length + officeDone.length}
              <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">
                done
              </span>
            </p>
          </div>

          <div className="surface-card rounded-xl px-3.5 py-3">
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Personal
            </p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[var(--text-primary)]">
              {personalDone.length}/
              {personalActive.length + personalDone.length}
              <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">
                done
              </span>
            </p>
          </div>

          <Link
            href="/pulse#tracker"
            className="surface-card card-interactive rounded-xl px-3.5 py-3"
          >
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Today&apos;s Spend
            </p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[var(--text-primary)]">
              ₹{initialData.budget.todaySpent.toLocaleString("en-IN")}
              <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">
                / ₹{initialData.budget.safeDaily.toLocaleString("en-IN")}
              </span>
            </p>
          </Link>

          <Link
            href="/pulse"
            className="surface-card card-interactive rounded-xl px-3.5 py-3"
          >
            <p className="text-[11px] font-medium text-[var(--text-muted)]">
              Habits
            </p>
            <p className="mt-1 text-base font-semibold tabular-nums text-[var(--text-primary)]">
              {initialData.habitSummary.done}/{initialData.habitSummary.total}
              <span className="ml-1.5 text-[11px] font-normal text-[var(--text-muted)]">
                checked
              </span>
            </p>
          </Link>
        </div>
      </header>

      {/* Main Single-Focus Add Bar */}
      <form
        onSubmit={handleAddTask}
        className="surface-card space-y-3 rounded-2xl p-3.5 sm:p-4"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              domain === "office"
                ? "Add an office task (e.g. Finish Playwright PR review)"
                : "Add a personal goal (e.g. 30 min walk, read AI QA notes)"
            }
            className="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={adding || !title.trim()}
            className="pressable inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-[var(--accent-main)] px-3.5 text-xs font-semibold text-zinc-950 transition disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setDomain("office")}
              className={cn(
                "pressable inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                domain === "office"
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-white/15"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              <Briefcase className="h-3.5 w-3.5" />
              Office
            </button>
            <button
              type="button"
              onClick={() => setDomain("personal")}
              className={cn(
                "pressable inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
                domain === "personal"
                  ? "bg-[var(--bg-elevated)] text-[var(--text-primary)] ring-1 ring-white/15"
                  : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              <User className="h-3.5 w-3.5" />
              Personal
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setPriority((p) => (p === "must" ? "normal" : "must"))
            }
            className={cn(
              "pressable inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition",
              priority === "must"
                ? "bg-amber-500/15 text-amber-400"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            <Flag className="h-3.5 w-3.5" />
            {priority === "must" ? "Must Do" : "Mark Must Do"}
          </button>
        </div>
      </form>

      {/* Carryover From Previous Days */}
      {carryoverTasks.length > 0 && (
        <section className="surface-card rounded-2xl p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold text-amber-400">
              Left unfinished ({carryoverTasks.length})
            </h2>
            <span className="text-[11px] text-[var(--text-muted)]">
              Bring forward or check off
            </span>
          </div>
          <div className="divide-y divide-[var(--border-hairline)]">
            {carryoverTasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task, true)}
                    aria-label="Mark completed"
                    className="pressable flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[var(--text-muted)]/50 text-transparent hover:border-emerald-400 hover:text-emerald-400"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <div className="min-w-0">
                    <p className="truncate text-sm text-[var(--text-primary)]">
                      {task.title}
                    </p>
                    <p className="text-[11px] capitalize text-[var(--text-muted)]">
                      {task.domain} · from {task.dueDate}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleMoveToToday(task)}
                    className="pressable rounded-lg bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)]"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task.id, true)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-rose-400"
                    aria-label="Delete task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Clean Segmented Tabs */}
      <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-elevated)] p-1">
        {(
          [
            { id: "all", label: `All (${activeToday.length})` },
            { id: "office", label: `Office (${officeActive.length})` },
            { id: "personal", label: `Personal (${personalActive.length})` },
            { id: "done", label: `Done (${doneToday.length})` },
          ] as Array<{ id: ViewTab; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setViewTab(tab.id)}
            className={cn(
              "pressable flex-1 rounded-lg py-2 text-xs font-medium transition",
              viewTab === tab.id
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-sm"
                : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Active Task List */}
      {viewTab !== "done" && (
        <section className="surface-card rounded-2xl px-4 py-2">
          {visibleActive.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[var(--text-primary)]">
                {doneCount > 0
                  ? "Everything here is complete"
                  : "Nothing queued yet"}
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Add 2–3 clear priorities above so today feels focused and calm.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[var(--border-hairline)]">
              {visibleActive.map((task) => (
                <div
                  key={task.id}
                  className="group flex min-h-[54px] items-center justify-between gap-3 py-2.5"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task)}
                      aria-label={`Complete ${task.title}`}
                      className={cn(
                        "pressable flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition",
                        task.priority === "must"
                          ? "border-amber-400 text-transparent hover:bg-amber-400/15"
                          : "border-[var(--text-muted)]/50 text-transparent hover:border-emerald-400"
                      )}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--text-primary)]">
                        {task.title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                        <span className="capitalize">{task.domain}</span>
                        {task.priority === "must" && (
                          <span className="text-amber-400">Must do</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveToTomorrow(task)}
                      title="Move to tomorrow"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTask(task.id)}
                      title="Delete"
                      className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Completed Today Section (Proof of Progress) */}
      {visibleDone.length > 0 && (
        <section className="surface-card rounded-2xl px-4 py-3">
          <button
            type="button"
            onClick={() => setShowCompleted((s) => !s)}
            className="flex w-full items-center justify-between text-left"
          >
            <span className="text-xs font-semibold text-emerald-400">
              Completed today ({visibleDone.length})
            </span>
            {showCompleted || viewTab === "done" ? (
              <ChevronUp className="h-4 w-4 text-[var(--text-muted)]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
            )}
          </button>

          {(showCompleted || viewTab === "done") && (
            <div className="mt-2 divide-y divide-[var(--border-hairline)]">
              {visibleDone.map((task) => (
                <div
                  key={task.id}
                  className="flex min-h-[48px] items-center justify-between gap-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleToggleTask(task)}
                      aria-label={`Undo ${task.title}`}
                      className="pressable flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-400"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                    <div className="min-w-0">
                      <p className="text-sm text-[var(--text-muted)] line-through">
                        {task.title}
                      </p>
                      <p className="text-[11px] capitalize text-[var(--text-muted)]">
                        {task.domain}
                        {task.completedAt
                          ? ` · ${new Date(task.completedAt).toLocaleTimeString(
                              "en-IN",
                              { hour: "numeric", minute: "2-digit" }
                            )}`
                          : ""}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task.id)}
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-rose-400"
                    aria-label="Delete completed task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Bottom 2-Column Momentum & Daily Confidence Check-In */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* 7-Day Proof of Progress */}
        <section className="surface-card flex flex-col justify-between rounded-2xl p-5">
          <div>
            <p className="text-xs font-semibold text-[var(--text-muted)]">
              Last 7 days progress
            </p>
            <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {initialData.recentCompletedCount} completed
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {initialData.officeDone7d} office · {initialData.personalDone7d}{" "}
              personal
            </p>
          </div>

          <div className="mt-5 flex h-20 items-end gap-2">
            {initialData.weekDays.map((day) => {
              const barHeight =
                day.completedCount > 0
                  ? Math.max(18, Math.round((day.completedCount / maxWeekBar) * 100))
                  : 8;
              const isToday = day.date === initialData.todayKey;
              return (
                <div
                  key={day.date}
                  title={`${day.date}: ${day.completedCount} completed`}
                  className="flex flex-1 flex-col items-center gap-1.5"
                >
                  <div className="flex h-14 w-full items-end rounded-md bg-[var(--bg-elevated)] p-0.5">
                    <div
                      className={cn(
                        "w-full rounded-sm transition-all",
                        day.completedCount > 0
                          ? isToday
                            ? "bg-emerald-400"
                            : "bg-emerald-400/55"
                          : "bg-transparent"
                      )}
                      style={{ height: `${barHeight}%` }}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[10px]",
                      isToday
                        ? "font-bold text-[var(--text-primary)]"
                        : "text-[var(--text-muted)]"
                    )}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>

          {initialData.recentCheckins.length > 0 && (
            <div className="mt-4 border-t border-[var(--border-hairline)] pt-3">
              <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">
                Recent wins you recorded
              </p>
              <ul className="space-y-1.5">
                {initialData.recentCheckins.slice(0, 3).map((c) => (
                  <li
                    key={c.id}
                    className="flex items-start justify-between gap-2 text-xs text-[var(--text-secondary)]"
                  >
                    <span className="line-clamp-1">{c.winNote}</span>
                    <span className="shrink-0 tabular-nums text-[10px] text-[var(--text-muted)]">
                      {c.id.slice(5)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Daily Confidence Check-In */}
        <form
          onSubmit={handleSaveCheckin}
          className="surface-card flex flex-col justify-between gap-4 rounded-2xl p-5"
        >
          <div className="space-y-3">
            <div>
              <p className="text-xs font-semibold text-[var(--text-muted)]">
                Evening check-in
              </p>
              <h2 className="mt-0.5 text-sm font-semibold text-[var(--text-primary)]">
                Build real confidence with proof
              </h2>
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-[var(--text-secondary)]">
                One thing I finished or handled well today
              </label>
              <textarea
                rows={2}
                value={winNote}
                onChange={(e) => setWinNote(e.target.value)}
                placeholder="Even small wins count — e.g. fixed a flaky test, walked 20 mins..."
                className="surface-elevated w-full rounded-xl p-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] text-[var(--text-secondary)]">
                #1 priority for tomorrow
              </label>
              <input
                type="text"
                value={tomorrowFocus}
                onChange={(e) => setTomorrowFocus(e.target.value)}
                placeholder="One clear focus so tomorrow starts calm"
                className="surface-elevated w-full rounded-xl px-2.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                <span>Confidence today</span>
                <span className="tabular-nums text-[var(--text-muted)]">
                  {confidence}/5
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setConfidence(lvl)}
                    className={cn(
                      "pressable rounded-lg py-1.5 text-xs font-semibold tabular-nums transition",
                      confidence === lvl
                        ? "bg-[var(--accent-main)] text-zinc-950"
                        : "surface-elevated text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Link
              href="/journey"
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Journey <ArrowRight className="h-3 w-3" />
            </Link>
            <button
              type="submit"
              disabled={savingCheckin}
              className="pressable rounded-xl bg-[var(--accent-main)] px-4 py-2 text-xs font-semibold text-zinc-950 disabled:opacity-50"
            >
              {savingCheckin ? "Saving..." : "Save Check-In"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
