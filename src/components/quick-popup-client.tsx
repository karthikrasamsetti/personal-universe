"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Wallet,
  NotebookPen,
  Scale,
  Mic,
  CheckCircle2,
  Loader2,
  ArrowRight,
  Zap,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { VoiceMicButton } from "@/components/voice-mic-button";
import { BrandLogo } from "@/components/brand-logo";
import type { ExpenseLog } from "@/components/daily-tracker-widget";

export function QuickPopupClient({
  initialExpenses,
  monthlyBudget = 25000,
  targetWeightKg = "72",
  themeMode = "obsidian",
  initialTab = "spend",
  sharedText = "",
}: {
  initialExpenses: ExpenseLog[];
  monthlyBudget?: number;
  targetWeightKg?: string;
  themeMode?: string;
  initialTab?: "spend" | "note" | "weight" | "voice";
  sharedText?: string;
}) {
  const [tab, setTab] = useState<"spend" | "note" | "weight" | "voice">(
    initialTab
  );
  const [expenses, setExpenses] = useState<ExpenseLog[]>(initialExpenses);

  // Quick Spend Form
  const [amount, setAmount] = useState("");
  const [title, setTitle] = useState(sharedText);
  const [category, setCategory] = useState("food");
  const [savingSpend, setSavingSpend] = useState(false);

  // Quick Daily Note Form
  const [noteText, setNoteText] = useState(sharedText);
  const [dailyStreamMode, setDailyStreamMode] = useState(true);
  const [savingNote, setSavingNote] = useState(false);

  // Weight Form
  const [weightKg, setWeightKg] = useState("");
  const [steps, setSteps] = useState("");
  const [savingWeight, setSavingWeight] = useState(false);

  // Voice Smart Split
  const [voiceText, setVoiceText] = useState(sharedText);
  const [savingVoice, setSavingVoice] = useState(false);

  // Live Budget Math
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const monthPrefix = todayKey.slice(0, 7);
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysLeft = Math.max(1, daysInMonth - now.getDate() + 1);

  const monthSpent = expenses
    .filter((e) => e.entryType === "expense" && e.logDate.startsWith(monthPrefix))
    .reduce((sum, e) => sum + e.amount, 0);
  const todaySpent = expenses
    .filter((e) => e.entryType === "expense" && e.logDate === todayKey)
    .reduce((sum, e) => sum + e.amount, 0);
  const monthLeft = Math.max(0, monthlyBudget - monthSpent);
  const safeDailyLimit = Math.round(monthLeft / daysLeft);

  async function handleSaveSpend(e: React.FormEvent) {
    e.preventDefault();
    const num = Number(amount);
    if (!title.trim() || !Number.isFinite(num) || num <= 0) return;
    setSavingSpend(true);
    try {
      const res = await fetch("/api/tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "expense",
          title: title.trim(),
          amount: Math.round(num),
          category,
          entryType: "expense",
        }),
      });
      const data = await res.json();
      if (data.expense) {
        setExpenses([data.expense, ...expenses]);
        toast.success(`Saved ₹${data.expense.amount} (${data.expense.title})`);
        setAmount("");
        setTitle("");
      }
    } finally {
      setSavingSpend(false);
    }
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: dailyStreamMode ? "" : "Quick Note",
          content: noteText.trim(),
          postType: "note",
          dailyStream: dailyStreamMode,
        }),
      });
      if (res.ok) {
        toast.success(
          dailyStreamMode
            ? "Added to today's Daily Quick Stream!"
            : "Saved note to Studio!"
        );
        setNoteText("");
      }
    } finally {
      setSavingNote(false);
    }
  }

  async function handleSaveWeight(e: React.FormEvent) {
    e.preventDefault();
    if (!weightKg.trim() && !steps.trim()) return;
    setSavingWeight(true);
    try {
      const res = await fetch("/api/tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "health",
          weightKg: weightKg.trim(),
          steps: Number(steps) || 0,
        }),
      });
      if (res.ok) {
        toast.success("Health check-in saved!");
        setWeightKg("");
        setSteps("");
      }
    } finally {
      setSavingWeight(false);
    }
  }

  async function handleSaveVoice(e: React.FormEvent) {
    e.preventDefault();
    if (!voiceText.trim()) return;
    setSavingVoice(true);
    try {
      const res = await fetch("/api/tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "voice-smart", transcript: voiceText }),
      });
      const data = await res.json();
      if (res.ok) {
        if (Array.isArray(data.savedExpenses) && data.savedExpenses.length > 0) {
          setExpenses((prev) => [...data.savedExpenses, ...prev]);
        }
        toast.success("Smart split logged!");
        setVoiceText("");
      }
    } finally {
      setSavingVoice(false);
    }
  }

  return (
    <div
      data-theme={themeMode}
      className="dot-canvas flex min-h-[100dvh] items-end justify-center bg-[var(--bg-canvas)] p-2 sm:items-center sm:p-4"
    >
      <div className="surface-card w-full max-w-md space-y-4 rounded-3xl p-5 shadow-2xl">
        {/* Compact Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <BrandLogo size={30} />
            <div>
              <p className="flex items-center gap-1 text-xs font-extrabold text-[var(--text-primary)]">
                <Zap className="h-3.5 w-3.5 text-amber-400" />
                Quick Universe Popup
              </p>
              <p className="text-[10px] text-[var(--text-muted)]">
                Instant log · auto-syncs across your OS
              </p>
            </div>
          </div>
          <Link
            href="/pulse"
            className="surface-elevated inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-bold text-amber-400"
          >
            Full App <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {/* Safe Daily Allowance Live Banner */}
        <div className="surface-elevated grid grid-cols-3 gap-2 rounded-2xl p-3 text-center">
          <div>
            <p className="text-[9px] font-bold uppercase text-[var(--text-muted)]">
              Today Spend
            </p>
            <p className="text-sm font-extrabold text-amber-400">
              ₹{todaySpent.toLocaleString("en-IN")}
            </p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase text-[var(--text-muted)]">
              Safe / Day
            </p>
            <p className="text-sm font-extrabold text-emerald-400">
              ₹{safeDailyLimit.toLocaleString("en-IN")}
            </p>
          </div>
          <div>
            <p className="text-[9px] font-bold uppercase text-[var(--text-muted)]">
              Month Left
            </p>
            <p className="text-sm font-extrabold text-[var(--text-primary)]">
              ₹{monthLeft.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-black/25 p-1">
          {[
            { id: "spend", label: "Spend ₹", icon: Wallet },
            { id: "note", label: "Note", icon: NotebookPen },
            { id: "voice", label: "Smart", icon: Mic },
            { id: "weight", label: "Weight", icon: Scale },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() =>
                  setTab(t.id as "spend" | "note" | "weight" | "voice")
                }
                className={cn(
                  "flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-bold transition",
                  tab === t.id
                    ? "bg-amber-400 text-zinc-950"
                    : "text-[var(--text-secondary)]"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {tab === "spend" && (
          <form onSubmit={handleSaveSpend} className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                required
                min={1}
                autoFocus
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="₹ Amount"
                className="surface-elevated rounded-xl px-3 py-2.5 text-sm font-bold text-amber-400 focus:outline-none"
              />
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Spent on what?"
                className="surface-elevated col-span-2 rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {["food", "travel", "bills", "shopping", "health", "investment", "other"].map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-[11px] font-semibold capitalize transition",
                      category === cat
                        ? "border-amber-400 bg-amber-400 text-zinc-950"
                        : "surface-elevated text-[var(--text-secondary)]"
                    )}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>

            <button
              type="submit"
              disabled={savingSpend}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-3 text-xs font-bold text-zinc-950"
            >
              {savingSpend ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Save Expense
            </button>
          </form>
        )}

        {tab === "note" && (
          <form onSubmit={handleSaveNote} className="space-y-3">
            <textarea
              rows={3}
              required
              autoFocus
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="1-line daily note, idea, or QA/AI learning..."
              className="surface-elevated w-full rounded-2xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none"
            />
            <div className="flex items-center justify-between text-xs">
              <label className="flex cursor-pointer items-center gap-2 text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={dailyStreamMode}
                  onChange={(e) => setDailyStreamMode(e.target.checked)}
                  className="h-4 w-4 accent-amber-400"
                />
                Append to today&apos;s Daily Stream (keeps Studio tidy)
              </label>
              <VoiceMicButton
                onTranscript={(txt) =>
                  setNoteText((prev) => (prev ? `${prev} ${txt}` : txt))
                }
              />
            </div>
            <button
              type="submit"
              disabled={savingNote}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 py-3 text-xs font-bold text-zinc-950"
            >
              {savingNote ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Save Daily Note
            </button>
          </form>
        )}

        {tab === "voice" && (
          <form onSubmit={handleSaveVoice} className="space-y-3">
            <textarea
              rows={3}
              required
              autoFocus
              value={voiceText}
              onChange={(e) => setVoiceText(e.target.value)}
              placeholder='Speak or type: "120 tea, weight 74.2kg, learned Playwright traces"'
              className="surface-elevated w-full rounded-2xl px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:outline-none"
            />
            <div className="flex gap-2">
              <VoiceMicButton
                onTranscript={(txt) =>
                  setVoiceText((prev) => (prev ? `${prev} ${txt}` : txt))
                }
              />
              <button
                type="submit"
                disabled={savingVoice}
                className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-amber-400 py-2.5 text-xs font-bold text-zinc-950"
              >
                {savingVoice ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                Smart Parse &amp; Save
              </button>
            </div>
          </form>
        )}

        {tab === "weight" && (
          <form onSubmit={handleSaveWeight} className="space-y-3">
            <p className="text-[11px] text-[var(--text-muted)]">
              Target Goal: <strong className="text-emerald-400">{targetWeightKg} kg</strong>
            </p>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                autoFocus
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="Weight (kg)"
                className="surface-elevated rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)]"
              />
              <input
                type="number"
                value={steps}
                onChange={(e) => setSteps(e.target.value)}
                placeholder="Steps (e.g. 8500)"
                className="surface-elevated rounded-xl px-3 py-2.5 text-sm text-[var(--text-primary)]"
              />
            </div>
            <button
              type="submit"
              disabled={savingWeight}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-400 py-3 text-xs font-bold text-zinc-950"
            >
              {savingWeight && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Fitness Check-In
            </button>
          </form>
        )}

        {/* Recent 3 Spends */}
        {expenses.length > 0 && (
          <div className="border-t border-[var(--border-hairline)] pt-3">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Latest Budget Entries
            </p>
            <div className="space-y-1">
              {expenses.slice(0, 3).map((ex) => (
                <div
                  key={ex.id}
                  className="flex items-center justify-between text-[11px]"
                >
                  <span className="truncate text-[var(--text-secondary)]">
                    {ex.title} <span className="text-[var(--text-muted)]">· {ex.category}</span>
                  </span>
                  <span className="shrink-0 font-bold text-amber-400">
                    ₹{ex.amount.toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
