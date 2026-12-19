"use client";

import { useState } from "react";
import {
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  NotebookPen,
  RotateCw,
  Shuffle,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

type Flashcard = {
  id: string;
  track: "Playwright" | "Performance" | "AI QA";
  question: string;
  answer: string;
  tip: string;
};

const DECK: Flashcard[] = [
  {
    id: "pw-1",
    track: "Playwright",
    question: "How do you systematically eliminate flaky tests in a Playwright CI pipeline?",
    answer:
      "Replace hard waits with auto-waiting web-first assertions (`expect(locator).toBeVisible()`), isolate test data per worker via API fixtures, prefer user-facing role locators (`getByRole`), and enable `trace: 'on-first-retry'` to inspect network/DOM snapshots on failures.",
    tip: "Mention Playwright worker isolation and trace-driven triage.",
  },
  {
    id: "pw-2",
    track: "Playwright",
    question: "When should you mock network responses (`page.route`) vs hit real APIs?",
    answer:
      "Mock third-party gateways, slow analytics, or rare edge errors (500, timeout, empty state) for speed and determinism. Keep core happy-path user flows integrated against real staging/seed APIs so schema regressions still get caught.",
    tip: "Balance fast feedback loops with contract confidence.",
  },
  {
    id: "pw-3",
    track: "Playwright",
    question: "Fixtures vs Page Object Model — how do you combine both cleanly?",
    answer:
      "Keep locators and single-page actions inside lean Page Objects, and compose authentication state, seeded API data, and page instances through Playwright `test.extend()` fixtures so tests stay declarative and parallel-safe.",
    tip: "Highlight `storageState` reuse for login speedups.",
  },
  {
    id: "perf-1",
    track: "Performance",
    question: "What is the difference between p50, p95, and p99 latency, and why do averages lie?",
    answer:
      "Averages hide tail latency spikes. p95 means 95% of requests finish under that threshold; p99 captures worst-case bottlenecks (GC pauses, DB lock contention, cold starts) experienced by heavy users under load.",
    tip: "Always pair latency percentiles with error rate & throughput (RPS).",
  },
  {
    id: "perf-2",
    track: "Performance",
    question: "How do you decide between Spike, Stress, Load, and Soak tests in k6 / JMeter?",
    answer:
      "Load verifies SLA under expected peak traffic. Stress ramps past peak to find the breaking point. Spike checks sudden bursts (flash sales, ticket drops). Soak runs steady load for hours to surface memory leaks, connection pool exhaustion, and disk growth.",
    tip: "Tie k6 `thresholds` directly into CI/CD release gates.",
  },
  {
    id: "perf-3",
    track: "Performance",
    question: "Your API response time doubles at 500 VUs while CPU is only 35%. What do you check first?",
    answer:
      "Look for I/O or lock bottlenecks: DB connection pool exhaustion, slow unindexed SQL queries, synchronous downstream HTTP calls, thread/event-loop blocking, or GC pause durations in APM/Grafana traces.",
    tip: "Low CPU + high latency almost always points to waiting/contention.",
  },
  {
    id: "ai-1",
    track: "AI QA",
    question: "How do you evaluate a RAG chatbot in automated regression testing?",
    answer:
      "Split evaluation into Retrieval (context recall & precision against expected chunks) and Generation (faithfulness/groundedness to retrieved context + answer relevance) using a versioned golden dataset and LLM-as-a-judge checks.",
    tip: "Track cost & latency budgets per evaluation run alongside accuracy.",
  },
  {
    id: "ai-2",
    track: "AI QA",
    question: "How do you test non-deterministic LLM outputs reliably inside CI?",
    answer:
      "Use structural schema assertions (Zod/JSON schema), invariant keyword/rubric checks, semantic similarity or judge scores with pass thresholds, temperature=0 for reproducible smoke suites, and snapshot human-reviewed golden cases.",
    tip: "Avoid exact string equality on free-form prose outputs.",
  },
  {
    id: "ai-3",
    track: "AI QA",
    question: "What security & reliability checks belong in an AI Agent test plan?",
    answer:
      "Direct/indirect prompt injection resistance, tool-call argument validation, authorization boundaries (preventing cross-user data leaks), infinite loop/max-step caps, timeout fallbacks, and graceful behavior when model rate limits fire.",
    tip: "Include negative cases where the agent must refuse or ask confirmation.",
  },
];

const TRACKS = ["All", "Playwright", "Performance", "AI QA"] as const;
type Track = (typeof TRACKS)[number];

export function QaFlashcardDrill({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [track, setTrack] = useState<Track>("All");
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMap, setStatusMap] = useState<Record<string, "strong" | "revise">>(() => {
    if (typeof window === "undefined") return {};
    try {
      return JSON.parse(window.localStorage.getItem("pu_qa_drill_status") || "{}");
    } catch {
      return {};
    }
  });

  if (!open) return null;

  const cards = track === "All" ? DECK : DECK.filter((c) => c.track === track);
  const card = cards[idx % cards.length] ?? DECK[0];
  const strongCount = Object.values(statusMap).filter((v) => v === "strong").length;

  function markCard(state: "strong" | "revise") {
    const next = { ...statusMap, [card.id]: state };
    setStatusMap(next);
    try {
      window.localStorage.setItem("pu_qa_drill_status", JSON.stringify(next));
    } catch {
      // ignore
    }
    setFlipped(false);
    setIdx((prev) => (prev + 1) % cards.length);
  }

  async function saveToStudio() {
    setSaving(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Interview Prep (${card.track}): ${card.question}`,
          content: `**Question:** ${card.question}\n\n**Answer:** ${card.answer}\n\n**Tip:** ${card.tip}`,
          postType: "learning",
          tags: [card.track.toLowerCase(), "interview", "qa"],
        }),
      });
      if (res.ok) {
        toast.success("Saved flashcard to Studio notes!");
      } else {
        toast.error("Could not save to Studio");
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="surface-card animate-fade-up w-full max-w-xl rounded-t-3xl p-5 sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-amber-400" />
            <div>
              <h2 className="text-sm font-extrabold text-[var(--text-primary)]">
                30-Sec Interview Flashcard Drill
              </h2>
              <p className="text-[10px] text-[var(--text-muted)]">
                Mastered {strongCount}/{DECK.length} cards · Tap card to flip
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="pressable surface-elevated rounded-xl p-1.5 text-[var(--text-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Track Filter */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {TRACKS.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTrack(t);
                  setIdx(0);
                  setFlipped(false);
                }}
                className={cn(
                  "pressable rounded-full px-3 py-1 text-[11px] font-bold transition",
                  track === t
                    ? "bg-amber-400 text-zinc-950"
                    : "surface-elevated text-[var(--text-secondary)]"
                )}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setFlipped(false);
              setIdx(Math.floor(Math.random() * cards.length));
            }}
            className="pressable surface-elevated inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-semibold text-sky-400"
          >
            <Shuffle className="h-3 w-3" /> Random
          </button>
        </div>

        {/* Interactive Card */}
        <button
          type="button"
          onClick={() => setFlipped((f) => !f)}
          className={cn(
            "pressable surface-elevated flex min-h-[210px] w-full flex-col justify-between rounded-3xl border p-5 text-left transition",
            flipped
              ? "border-emerald-400/50 bg-emerald-500/5"
              : "border-amber-400/30 hover:border-amber-400/60"
          )}
        >
          <div className="flex items-center justify-between">
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
                flipped
                  ? "bg-emerald-400/20 text-emerald-300"
                  : "bg-amber-400/20 text-amber-300"
              )}
            >
              {card.track} · {flipped ? "Answer" : "Question"}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
              <RotateCw className="h-3 w-3" />
              {idx + 1}/{cards.length}
            </span>
          </div>

          <div className="my-4">
            {flipped ? (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed text-[var(--text-primary)] sm:text-sm">
                  {card.answer}
                </p>
                <p className="rounded-xl bg-black/25 px-3 py-2 text-[11px] text-amber-300">
                  Tip: {card.tip}
                </p>
              </div>
            ) : (
              <p className="text-base font-bold leading-snug text-[var(--text-primary)] sm:text-lg">
                {card.question}
              </p>
            )}
          </div>

          <p className="text-[10px] font-semibold text-[var(--text-muted)]">
            {statusMap[card.id] === "strong"
              ? "Marked: Strong"
              : statusMap[card.id] === "revise"
                ? "Marked: Needs Revision"
                : "Tap anywhere on card to reveal answer"}
          </p>
        </button>

        {/* Controls */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIdx((prev) => (prev - 1 + cards.length) % cards.length);
              }}
              className="pressable surface-elevated rounded-xl p-2 text-[var(--text-secondary)]"
              aria-label="Previous card"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setIdx((prev) => (prev + 1) % cards.length);
              }}
              className="pressable surface-elevated rounded-xl p-2 text-[var(--text-secondary)]"
              aria-label="Next card"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={saveToStudio}
              disabled={saving}
              className="pressable surface-elevated inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-semibold text-sky-400"
            >
              <NotebookPen className="h-3.5 w-3.5" />
              Save to Studio
            </button>
            <button
              type="button"
              onClick={() => markCard("revise")}
              className="pressable rounded-xl border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-300"
            >
              Revise Later
            </button>
            <button
              type="button"
              onClick={() => markCard("strong")}
              className="pressable inline-flex items-center gap-1 rounded-xl bg-emerald-400 px-3 py-2 text-[11px] font-bold text-zinc-950"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Strong
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
