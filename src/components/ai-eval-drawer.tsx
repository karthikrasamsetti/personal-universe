"use client";

import { useState } from "react";
import { FlaskConical, Play, Loader2, X, Clock, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { DEFAULT_CHAT_MODEL, FAST_MODEL } from "@/lib/ai-constants";

type EvalResult = {
  output: string;
  latencyMs: number;
  modelId: string;
  ragMode: string | null;
  ragMatches: Array<{ title: string; sourceType: string; similarity: number }>;
  quota: { used: number; limit: number; remaining: number };
};

export function AiEvalDrawer({
  onSaveToStudio,
}: {
  onSaveToStudio: (title: string, content: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [prompt, setPrompt] = useState(
    "Summarize Karthik's 4+ yrs QA Automation & Performance profile and verify how it connects to AI in QA."
  );
  const [modelId, setModelId] = useState<string>(FAST_MODEL);
  const [checkRag, setCheckRag] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<EvalResult | null>(null);

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setRunning(true);
    try {
      const res = await fetch("/api/ai/eval", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, modelId, checkRag }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Eval failed");
        return;
      }
      setResult(data);
    } finally {
      setRunning(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="surface-elevated inline-flex shrink-0 items-center gap-2 rounded-2xl px-4 py-3 text-xs font-bold text-sky-400 transition hover:border-sky-400/40"
      >
        <FlaskConical className="h-4 w-4" />
        AI Eval Sandbox
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="surface-card max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl p-5 shadow-2xl sm:rounded-3xl sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                  AI in QA · Latency &amp; RAG Grounding Evaluator
                </p>
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  Prompt &amp; Benchmark Sandbox
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRun} className="space-y-3">
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Enter a test prompt to evaluate latency and RAG grounding..."
                className="surface-elevated w-full rounded-2xl p-3 text-xs text-[var(--text-primary)] focus:outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value)}
                    className="surface-elevated rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  >
                    <option value={FAST_MODEL}>Gemini 3.5 Flash Lite</option>
                    <option value={DEFAULT_CHAT_MODEL}>Gemini 3.5 Flash</option>
                  </select>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-[var(--text-secondary)]">
                    <input
                      type="checkbox"
                      checked={checkRag}
                      onChange={(e) => setCheckRag(e.target.checked)}
                    />
                    Include pgvector RAG Context
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={running}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 disabled:opacity-60"
                >
                  {running ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  Run Eval
                </button>
              </div>
            </form>

            {result && (
              <div className="mt-5 space-y-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-400">
                    <Clock className="h-3 w-3" />
                    {result.latencyMs} ms
                  </span>
                  {result.ragMode && (
                    <span className="surface-elevated rounded-full px-2.5 py-0.5 text-[var(--text-secondary)]">
                      RAG: {result.ragMode} ({result.ragMatches.length} hits)
                    </span>
                  )}
                  <span className="surface-elevated rounded-full px-2.5 py-0.5 text-[var(--text-muted)]">
                    Quota: {result.quota.used}/{result.quota.limit} today
                  </span>
                </div>

                {result.ragMatches.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {result.ragMatches.map((m, i) => (
                      <span
                        key={i}
                        className="rounded-lg border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300"
                      >
                        {m.title} ({m.similarity})
                      </span>
                    ))}
                  </div>
                )}

                <div className="surface-elevated whitespace-pre-wrap rounded-2xl p-4 leading-relaxed text-[var(--text-primary)]">
                  {result.output}
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      onSaveToStudio(
                        `AI Eval Benchmark (${result.latencyMs}ms)`,
                        `**Prompt:** ${prompt}\n\n**Latency:** ${result.latencyMs}ms (${result.modelId})\n\n**Output:**\n${result.output}`
                      );
                      setOpen(false);
                      toast.success("Loaded benchmark into Studio composer!");
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-400 px-3.5 py-1.5 text-[11px] font-bold text-zinc-950"
                  >
                    <Sparkles className="h-3 w-3" />
                    Save Benchmark to Studio
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
