"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Scale,
  Wallet,
  Mic,
  Plus,
  Trash2,
  Loader2,
  Sparkles,
  CheckCircle2,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { VoiceMicButton } from "@/components/voice-mic-button";
import { MonthlyLedgerDrawer } from "@/components/monthly-ledger-drawer";

export type HealthLog = {
  id: string;
  logDate: string;
  weightKg: string;
  steps: number;
  waterLiters: string;
  mood: number;
  note: string;
};

export type ExpenseLog = {
  id: string;
  title: string;
  amount: number;
  category: string;
  entryType: string;
  logDate: string;
  note: string;
};

export function DailyTrackerWidget({
  initialHealth,
  initialExpenses,
  targetWeightKg = "72",
  monthlyBudget = 25000,
}: {
  initialHealth: HealthLog[];
  initialExpenses: ExpenseLog[];
  targetWeightKg?: string;
  monthlyBudget?: number;
}) {
  const [tab, setTab] = useState<"voice" | "health" | "budget">("voice");
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [health, setHealth] = useState<HealthLog[]>(initialHealth);
  const [expenses, setExpenses] = useState<ExpenseLog[]>(initialExpenses);

  // Voice Smart Splitter
  const [transcript, setTranscript] = useState("");
  const [splitting, setSplitting] = useState(false);

  // Health Form
  const [weightKg, setWeightKg] = useState("");
  const [steps, setSteps] = useState("");
  const [healthNote, setHealthNote] = useState("");
  const [savingHealth, setSavingHealth] = useState(false);

  // Budget Form
  const [spendTitle, setSpendTitle] = useState("");
  const [spendAmount, setSpendAmount] = useState("");
  const [spendCategory, setSpendCategory] = useState("food");
  const [entryType, setEntryType] = useState<"expense" | "saving">("expense");
  const [savingExpense, setSavingExpense] = useState(false);

  const numericWeights = health
    .map((h) => ({ date: h.logDate, val: Number(h.weightKg) }))
    .filter((x) => Number.isFinite(x.val) && x.val > 20)
    .slice(0, 12)
    .reverse();

  const latestWeight =
    numericWeights.length > 0 ? numericWeights[numericWeights.length - 1].val : null;
  const targetNum = Number(targetWeightKg) || 72;

  const nowRef = new Date();
  const todayDateKey = nowRef.toISOString().slice(0, 10);
  const currentMonthPrefix = todayDateKey.slice(0, 7);
  const daysInMonth = new Date(
    nowRef.getFullYear(),
    nowRef.getMonth() + 1,
    0
  ).getDate();
  const daysLeft = Math.max(1, daysInMonth - nowRef.getDate() + 1);
  const todaySpent = expenses
    .filter((e) => e.entryType === "expense" && e.logDate === todayDateKey)
    .reduce((acc, e) => acc + e.amount, 0);
  const monthlySpent = expenses
    .filter(
      (e) =>
        e.entryType === "expense" && e.logDate.startsWith(currentMonthPrefix)
    )
    .reduce((acc, e) => acc + e.amount, 0);
  const safeDailyLimit = Math.round(
    Math.max(0, monthlyBudget - monthlySpent) / daysLeft
  );
  const monthlySaved = expenses
    .filter(
      (e) => e.entryType === "saving" && e.logDate.startsWith(currentMonthPrefix)
    )
    .reduce((acc, e) => acc + e.amount, 0);

  async function handleVoiceSmartSave(e: React.FormEvent) {
    e.preventDefault();
    if (!transcript.trim()) return;
    setSplitting(true);
    try {
      const res = await fetch("/api/tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "voice-smart", transcript }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Could not save voice log");
        return;
      }
      if (data.savedHealth) {
        setHealth((prev) => [data.savedHealth, ...prev]);
      }
      if (Array.isArray(data.savedExpenses) && data.savedExpenses.length > 0) {
        setExpenses((prev) => [...data.savedExpenses, ...prev]);
      }
      const parts: string[] = [];
      if (data.savedHealth) parts.push("Health");
      if (data.savedExpenses?.length) parts.push(`${data.savedExpenses.length} Spend`);
      if (data.savedPost) parts.push("Learning Note");
      toast.success(
        parts.length > 0
          ? `Saved (${data.mode}): ${parts.join(" + ")}`
          : "Logged!"
      );
      setTranscript("");
    } finally {
      setSplitting(false);
    }
  }

  async function handleAddHealth(e: React.FormEvent) {
    e.preventDefault();
    if (!weightKg.trim() && !steps.trim()) return;
    setSavingHealth(true);
    try {
      const res = await fetch("/api/tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "health",
          weightKg: weightKg.trim(),
          steps: Number(steps) || 0,
          note: healthNote.trim(),
        }),
      });
      const data = await res.json();
      if (data.health) {
        setHealth([data.health, ...health]);
        setWeightKg("");
        setSteps("");
        setHealthNote("");
        toast.success("Weight & fitness check-in saved!");
      }
    } finally {
      setSavingHealth(false);
    }
  }

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    const amountNum = Number(spendAmount);
    if (!spendTitle.trim() || !Number.isFinite(amountNum) || amountNum <= 0) {
      return;
    }
    setSavingExpense(true);
    try {
      const res = await fetch("/api/tracker", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "expense",
          title: spendTitle.trim(),
          amount: Math.round(amountNum),
          category: spendCategory,
          entryType,
        }),
      });
      const data = await res.json();
      if (data.expense) {
        setExpenses([data.expense, ...expenses]);
        setSpendTitle("");
        setSpendAmount("");
        toast.success(
          entryType === "saving" ? "Savings logged!" : "Expense logged!"
        );
      }
    } finally {
      setSavingExpense(false);
    }
  }

  async function handleDelete(itemType: "health" | "expense", id: string) {
    await fetch(
      `/api/tracker?type=${itemType}&id=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (itemType === "health") {
      setHealth((p) => p.filter((x) => x.id !== id));
    } else {
      setExpenses((p) => p.filter((x) => x.id !== id));
    }
  }

  // Weight trend sparkline points
  let sparkPoints = "";
  if (numericWeights.length >= 2) {
    const minW = Math.min(...numericWeights.map((w) => w.val)) - 0.5;
    const maxW = Math.max(...numericWeights.map((w) => w.val)) + 0.5;
    const range = Math.max(1, maxW - minW);
    sparkPoints = numericWeights
      .map((w, idx) => {
        const x = (idx / (numericWeights.length - 1)) * 220;
        const y = 46 - ((w.val - minW) / range) * 38;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  }

  // Last 7 days daily ₹ spending bars + category breakdown
  const todayRef = new Date();
  const last7Days: Array<{ key: string; label: string; total: number }> = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayRef);
    d.setDate(todayRef.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString("en-IN", { weekday: "narrow" });
    const total = expenses
      .filter((ex) => ex.entryType === "expense" && ex.logDate === key)
      .reduce((sum, ex) => sum + ex.amount, 0);
    last7Days.push({ key, label, total });
  }
  const maxDailySpend = Math.max(100, ...last7Days.map((d) => d.total));
  const categoryTotals = Array.from(
    expenses
      .filter(
        (ex) =>
          ex.entryType === "expense" && ex.logDate.startsWith(currentMonthPrefix)
      )
      .reduce((map, ex) => {
        map.set(ex.category, (map.get(ex.category) ?? 0) + ex.amount);
        return map;
      }, new Map<string, number>())
      .entries()
  )
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <section
      id="tracker"
      className="surface-card rounded-3xl p-5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Daily Voice, Weight &amp; Budget OS
          </h2>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setLedgerOpen(true)}
            className="pressable surface-elevated inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[10px] font-bold text-sky-400 hover:border-sky-400/40"
            title="Open Full Month Ledger & CSV Export"
          >
            <History className="h-3 w-3" /> Ledger
          </button>
          <div className="flex gap-1 rounded-xl bg-black/20 p-1">
          {[
            { id: "voice", label: "Voice", icon: Mic },
            { id: "health", label: "Weight", icon: Scale },
            { id: "budget", label: "Spend", icon: Wallet },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as "voice" | "health" | "budget")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition",
                  tab === t.id
                    ? "bg-amber-400 text-zinc-950"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className="h-3 w-3" />
                {t.label}
              </button>
            );
          })}
        </div>
        </div>
      </div>

      {tab === "voice" && (
        <div className="space-y-3">
          <div className="surface-elevated flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2 text-[11px]">
            <span>
              Today: <strong className="text-amber-400">₹{todaySpent.toLocaleString("en-IN")}</strong>{" "}
              <span className="text-[var(--text-muted)]">· Safe ₹{safeDailyLimit.toLocaleString("en-IN")}/day</span>
            </span>
            <span className="font-semibold text-emerald-400">
              {latestWeight !== null ? `${latestWeight} kg` : "Log weight"}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              { amount: 40, title: "Tea / Snack", category: "food" },
              { amount: 120, title: "Meal / Tiffin", category: "food" },
              { amount: 250, title: "Auto / Metro", category: "travel" },
            ].map((preset) => (
              <button
                key={preset.title}
                type="button"
                disabled={savingExpense}
                onClick={async () => {
                  setSavingExpense(true);
                  try {
                    const res = await fetch("/api/tracker", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        type: "expense",
                        title: preset.title,
                        amount: preset.amount,
                        category: preset.category,
                        entryType: "expense",
                      }),
                    });
                    const data = await res.json();
                    if (data.expense) {
                      setExpenses((prev) => [data.expense, ...prev]);
                      toast.success(`Logged ₹${preset.amount} · ${preset.title}`);
                    }
                  } finally {
                    setSavingExpense(false);
                  }
                }}
                className="pressable rounded-xl border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-[10px] font-bold text-amber-300 hover:bg-amber-500/20 disabled:opacity-50"
              >
                +₹{preset.amount} {preset.title}
              </button>
            ))}
          </div>

          <form onSubmit={handleVoiceSmartSave} className="space-y-3">
            <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
              Speak or type your day in one sentence—smart parser splits{" "}
              <strong className="text-emerald-400">Weight</strong>,{" "}
              <strong className="text-amber-400">Spend (₹)</strong>, and{" "}
              <strong className="text-sky-400">Learnings</strong> automatically.
            </p>
            <textarea
              rows={3}
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder='Example: "Weight 74.2 kg, walked 8500 steps, spent 180 on coffee, learned Playwright API mocking"'
              className="surface-elevated w-full rounded-2xl p-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            <div className="flex items-center justify-between gap-2">
              <VoiceMicButton
                onTranscript={(text) =>
                  setTranscript((prev) => (prev ? `${prev} ${text}` : text))
                }
              />
              <button
                type="submit"
                disabled={splitting || !transcript.trim()}
                className="pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-400 py-2.5 text-xs font-bold text-zinc-950 disabled:opacity-50"
              >
                {splitting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Smart Split &amp; Save
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === "health" && (
        <div className="space-y-3">
          <div className="surface-elevated flex items-center justify-between rounded-2xl p-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Latest vs Goal ({targetWeightKg} kg)
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-emerald-400">
                {latestWeight !== null ? `${latestWeight} kg` : "Log today"}
                {latestWeight !== null && (
                  <span className="ml-2 text-xs font-semibold text-[var(--text-secondary)]">
                    ({(latestWeight - targetNum).toFixed(1)} kg to goal)
                  </span>
                )}
              </p>
            </div>
            {sparkPoints && (
              <svg width="110" height="48" viewBox="0 0 220 50" className="shrink-0">
                <polyline
                  fill="none"
                  stroke="#34d399"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparkPoints}
                />
              </svg>
            )}
          </div>

          <form onSubmit={handleAddHealth} className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              placeholder="Weight (kg)"
              className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="number"
              value={steps}
              onChange={(e) => setSteps(e.target.value)}
              placeholder="Steps (e.g. 8000)"
              className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={healthNote}
              onChange={(e) => setHealthNote(e.target.value)}
              placeholder="Workout / diet note..."
              className="surface-elevated col-span-2 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              disabled={savingHealth}
              className="col-span-2 rounded-xl bg-emerald-400 py-2 text-xs font-bold text-zinc-950"
            >
              {savingHealth ? "Saving..." : "Log Weight & Fitness"}
            </button>
          </form>

          <div className="max-h-36 space-y-1.5 overflow-y-auto">
            {health.slice(0, 6).map((h) => (
              <div
                key={h.id}
                className="surface-elevated flex items-center justify-between rounded-xl px-3 py-2 text-[11px]"
              >
                <div>
                  <span className="font-bold text-emerald-400">
                    {h.weightKg ? `${h.weightKg} kg` : "Fitness"}
                  </span>
                  {h.steps > 0 && (
                    <span className="ml-2 text-[var(--text-secondary)]">
                      · {h.steps.toLocaleString()} steps
                    </span>
                  )}
                  <span className="ml-2 text-[var(--text-muted)]">
                    {h.logDate}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete("health", h.id)}
                  className="text-[var(--text-muted)] hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "budget" && (
        <div className="space-y-3">
          <div className="surface-elevated rounded-2xl p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[var(--text-secondary)]">
                Month Spend ({currentMonthPrefix})
              </span>
              <span className="font-extrabold text-amber-400">
                ₹{monthlySpent.toLocaleString("en-IN")} / ₹
                {monthlyBudget.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/30">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  monthlySpent > monthlyBudget ? "bg-rose-400" : "bg-amber-400"
                )}
                style={{
                  width: `${Math.min(100, Math.round((monthlySpent / Math.max(1, monthlyBudget)) * 100))}%`,
                }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-[var(--text-secondary)]">
                Today: <strong className="text-amber-400">₹{todaySpent.toLocaleString("en-IN")}</strong> · Safe Limit:{" "}
                <strong className="text-emerald-400">₹{safeDailyLimit.toLocaleString("en-IN")}/day</strong>
              </span>
              <Link
                href="/quick?tab=spend"
                className="font-bold text-sky-400 hover:underline"
              >
                Mini Popup →
              </Link>
            </div>
            {monthlySaved > 0 && (
              <p className="mt-1.5 text-[10px] font-semibold text-emerald-400">
                Saved / Invested this month: ₹{monthlySaved.toLocaleString("en-IN")}
              </p>
            )}

            {/* 7-Day Daily Spend Visual Bar Chart */}
            <div className="mt-3 border-t border-white/10 pt-2.5">
              <div className="mb-1.5 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                <span>Last 7 Days Spend Trend</span>
                <span>
                  {Math.round((monthlySpent / Math.max(1, monthlyBudget)) * 100)}% of budget
                </span>
              </div>
              <div className="flex h-12 items-end gap-1.5">
                {last7Days.map((day) => {
                  const pct = Math.max(
                    day.total > 0 ? 14 : 6,
                    Math.round((day.total / maxDailySpend) * 100)
                  );
                  return (
                    <div
                      key={day.key}
                      title={`${day.key}: ₹${day.total.toLocaleString("en-IN")}`}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <div className="flex h-8 w-full items-end rounded bg-black/25 p-0.5">
                        <div
                          className={cn(
                            "w-full rounded-sm transition-all",
                            day.total > 0 ? "bg-amber-400" : "bg-white/10"
                          )}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-[9px] text-[var(--text-muted)]">
                        {day.label}
                      </span>
                    </div>
                  );
                })}
              </div>
              {categoryTotals.length > 0 && (
                <div className="mt-2.5 space-y-1.5">
                  <div className="flex h-2 overflow-hidden rounded-full bg-black/30">
                    {categoryTotals.map(([cat, total], idx) => {
                      const barColors = [
                        "bg-amber-400",
                        "bg-emerald-400",
                        "bg-sky-400",
                        "bg-rose-400",
                      ];
                      const share = Math.max(
                        6,
                        Math.round((total / Math.max(1, monthlySpent)) * 100)
                      );
                      return (
                        <div
                          key={cat}
                          title={`${cat}: ₹${total.toLocaleString("en-IN")}`}
                          className={barColors[idx % barColors.length]}
                          style={{ width: `${share}%` }}
                        />
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {categoryTotals.map(([cat, total], idx) => {
                      const dotColors = [
                        "bg-amber-400",
                        "bg-emerald-400",
                        "bg-sky-400",
                        "bg-rose-400",
                      ];
                      return (
                        <span
                          key={cat}
                          className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] text-[var(--text-secondary)]"
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              dotColors[idx % dotColors.length]
                            )}
                          />
                          {cat}: ₹{total.toLocaleString("en-IN")}
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          <form onSubmit={handleAddExpense} className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                required
                value={spendTitle}
                onChange={(e) => setSpendTitle(e.target.value)}
                placeholder="Item / SIP"
                className="surface-elevated col-span-2 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
              <input
                type="number"
                required
                min={1}
                value={spendAmount}
                onChange={(e) => setSpendAmount(e.target.value)}
                placeholder="₹ Amount"
                className="surface-elevated rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={spendCategory}
                onChange={(e) => setSpendCategory(e.target.value)}
                className="surface-elevated rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <option value="food">Food</option>
                <option value="travel">Travel</option>
                <option value="bills">Bills</option>
                <option value="shopping">Shopping</option>
                <option value="health">Health</option>
                <option value="investment">SIP / Invest</option>
                <option value="other">Other</option>
              </select>
              <select
                value={entryType}
                onChange={(e) =>
                  setEntryType(e.target.value as "expense" | "saving")
                }
                className="surface-elevated rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
              >
                <option value="expense">Expense</option>
                <option value="saving">Saving</option>
              </select>
              <button
                type="submit"
                disabled={savingExpense}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </form>

          <div className="max-h-36 space-y-1.5 overflow-y-auto">
            {expenses.slice(0, 6).map((ex) => (
              <div
                key={ex.id}
                className="surface-elevated flex items-center justify-between rounded-xl px-3 py-2 text-[11px]"
              >
                <div className="min-w-0 truncate">
                  <span
                    className={cn(
                      "font-bold",
                      ex.entryType === "saving" ? "text-emerald-400" : "text-amber-400"
                    )}
                  >
                    {ex.entryType === "saving" ? "+" : "-"}₹
                    {ex.amount.toLocaleString("en-IN")}
                  </span>
                  <span className="ml-2 font-medium text-[var(--text-primary)]">
                    {ex.title}
                  </span>
                  <span className="ml-1.5 text-[var(--text-muted)]">
                    · {ex.category}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete("expense", ex.id)}
                  className="text-[var(--text-muted)] hover:text-rose-400"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      <MonthlyLedgerDrawer
        open={ledgerOpen}
        onClose={() => setLedgerOpen(false)}
        expenses={expenses}
        health={health}
        monthlyBudget={monthlyBudget}
        targetWeightKg={targetWeightKg}
        onDelete={handleDelete}
      />
    </section>
  );
}
