"use client";

import { useEffect, useState } from "react";
import { Terminal, Bot, Activity, Globe, Code2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PortfolioAppItem } from "@/db/schema";

const TEST_LINES = [
  { file: "auth.spec.ts", label: "valid owner session & redirect guard", ms: 214, pass: true },
  { file: "mobile.spec.ts", label: "zero horizontal overflow on 412x915", ms: 342, pass: true },
  { file: "agent.spec.ts", label: "LangGraph verifier blocks hallucinated call", ms: 618, pass: true },
  { file: "perf.k6.js", label: "p95 latency < 250ms @ 2.5x peak traffic", ms: 890, pass: true },
  { file: "rag.eval.ts", label: "Graph RAG KūzuDB grounded citation check", ms: 465, pass: true },
];

const AGENT_TRACE = [
  { role: "story", text: "Verify peak checkout throughput & generate k6 stress profile." },
  { role: "plan", text: "LangGraph → Drafted 250 VU ramp (2m hold, p95 < 250ms gate)" },
  { role: "tool", text: "k6 run --out json=metrics.json perf/checkout.js" },
  { role: "eval", text: "p95=184ms · 0% 5xx · Thresholds PASSED ✓" },
];

export function PortfolioLiveRunner() {
  const [mode, setMode] = useState<"playwright" | "agent" | "k6">("playwright");
  const [step, setStep] = useState(1);

  useEffect(() => {
    const id = window.setInterval(() => {
      setStep((s) => (s >= 5 ? 1 : s + 1));
    }, 1100);
    return () => window.clearInterval(id);
  }, [mode]);

  return (
    <div className="surface-card overflow-hidden rounded-3xl border border-amber-400/20 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-black/25 px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
          <span className="ml-2 font-mono text-[11px] text-[var(--text-muted)]">
            {mode === "playwright"
              ? "playwright test --reporter=line"
              : mode === "agent"
                ? "langgraph perfagent stream"
                : "k6 run --vus 250 stress.js"}
          </span>
        </div>

        <div className="flex gap-1">
          {[
            { id: "playwright", label: "Test", icon: Terminal },
            { id: "agent", label: "Agent", icon: Bot },
            { id: "k6", label: "k6", icon: Activity },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setMode(t.id as "playwright" | "agent" | "k6");
                  setStep(1);
                }}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition",
                  mode === t.id
                    ? "bg-amber-400 text-zinc-950"
                    : "text-[var(--text-secondary)] hover:bg-white/5"
                )}
              >
                <Icon className="h-3 w-3" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="min-h-[188px] space-y-2 p-4 font-mono text-[11px]">
        {mode === "playwright" &&
          TEST_LINES.slice(0, step).map((line, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-2 rounded-lg bg-black/20 px-2.5 py-1.5"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-bold text-emerald-400">✓</span>
                <span className="shrink-0 text-sky-400">{line.file}</span>
                <span className="truncate text-[var(--text-secondary)]">
                  {line.label}
                </span>
              </div>
              <span className="shrink-0 text-[10px] text-amber-400">
                {line.ms}ms
              </span>
            </div>
          ))}

        {mode === "agent" &&
          AGENT_TRACE.slice(0, Math.min(step, AGENT_TRACE.length)).map((row, i) => (
            <div
              key={i}
              className="flex items-start gap-2 rounded-lg bg-black/20 px-2.5 py-1.5"
            >
              <span className="shrink-0 rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                {row.role}
              </span>
              <span className="text-[var(--text-primary)]">{row.text}</span>
            </div>
          ))}

        {mode === "k6" && (
          <div className="space-y-3 pt-1">
            <div className="grid grid-cols-3 gap-2">
              <div className="surface-elevated rounded-xl p-2.5 text-center">
                <p className="text-[9px] uppercase text-[var(--text-muted)]">
                  Peak Scale
                </p>
                <p className="text-sm font-extrabold text-amber-400">2.5× Load</p>
              </div>
              <div className="surface-elevated rounded-xl p-2.5 text-center">
                <p className="text-[9px] uppercase text-[var(--text-muted)]">
                  p95 Latency
                </p>
                <p className="text-sm font-extrabold text-emerald-400">
                  {168 + step * 4} ms
                </p>
              </div>
              <div className="surface-elevated rounded-xl p-2.5 text-center">
                <p className="text-[9px] uppercase text-[var(--text-muted)]">
                  Error Rate
                </p>
                <p className="text-sm font-extrabold text-sky-400">0.00%</p>
              </div>
            </div>
            <svg viewBox="0 0 280 54" className="h-14 w-full">
              <polyline
                fill="none"
                stroke="#f59e0b"
                strokeWidth="2.5"
                strokeLinecap="round"
                points="0,46 40,42 80,30 120,24 160,16 200,19 240,12 280,14"
              />
              <polyline
                fill="none"
                stroke="#34d399"
                strokeWidth="2"
                strokeDasharray="4 3"
                points="0,48 40,46 80,41 120,38 160,34 200,36 240,32 280,30"
              />
            </svg>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between border-t border-[var(--border-hairline)] bg-black/20 px-4 py-2 font-mono text-[10px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5 text-emerald-400">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
          QualiBrix · OnTrac · LeaseLock Verified
        </span>
        <span>live telemetry</span>
      </div>
    </div>
  );
}

export function PortfolioFilterGrid({ apps }: { apps: PortfolioAppItem[] }) {
  const [filter, setFilter] = useState<"all" | "ai" | "apps" | "qa">("all");

  const filtered = apps.filter((app) => {
    if (filter === "all") return true;
    const text = `${app.name} ${app.platform} ${app.description} ${app.stack.join(" ")}`.toLowerCase();
    if (filter === "ai") return /langgraph|rag|agent|llm|ai|gemini|claude/.test(text);
    if (filter === "apps") return Boolean(app.url && !app.url.includes("github.io/#")) || /full-stack|pwa|health|budget/.test(text);
    return /playwright|k6|pytest|perf|qa|triage|utaf/.test(text);
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: `All Builds (${apps.length})` },
          { id: "ai", label: "AI Agents & RAG" },
          { id: "apps", label: "Full-Stack Live Apps" },
          { id: "qa", label: "QA & k6 Performance" },
        ].map((chip) => (
          <button
            key={chip.id}
            type="button"
            onClick={() => setFilter(chip.id as "all" | "ai" | "apps" | "qa")}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition",
              filter === chip.id
                ? "border-amber-400 bg-amber-400 text-zinc-950"
                : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {filtered.map((app) => (
          <div
            key={app.id}
            className="surface-card card-interactive flex min-w-0 flex-col justify-between rounded-3xl p-5"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-400">
                  {app.status}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {app.platform}
                </span>
              </div>
              <h3 className="mt-2.5 text-base font-bold text-[var(--text-primary)]">
                {app.name}
              </h3>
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
                  <Globe className="h-3 w-3" /> Live App
                </a>
              )}
              {app.githubUrl && (
                <a
                  href={app.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-elevated inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Code2 className="h-3 w-3" /> Source Code
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
