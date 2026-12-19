"use client";

import { useMemo, useState } from "react";
import {
  Download,
  Scale,
  Search,
  Trash2,
  Wallet,
  X,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { ExpenseLog, HealthLog } from "@/components/daily-tracker-widget";

const EXPENSE_CATS = [
  "all",
  "food",
  "travel",
  "bills",
  "shopping",
  "health",
  "investment",
  "other",
] as const;

export function MonthlyLedgerDrawer({
  open,
  onClose,
  expenses,
  health,
  monthlyBudget,
  targetWeightKg,
  onDelete,
}: {
  open: boolean;
  onClose: () => void;
  expenses: ExpenseLog[];
  health: HealthLog[];
  monthlyBudget: number;
  targetWeightKg: string;
  onDelete: (type: "health" | "expense", id: string) => Promise<void>;
}) {
  const [ledgerTab, setLedgerTab] = useState<"expenses" | "weight">("expenses");
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");
  const currentMonth = new Date().toISOString().slice(0, 7);

  const monthExpenses = useMemo(
    () => expenses.filter((e) => e.logDate.startsWith(currentMonth)),
    [expenses, currentMonth]
  );

  const filteredExpenses = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expenses.filter((e) => {
      if (category !== "all" && e.category !== category) return false;
      if (
        q &&
        !`${e.title} ${e.category} ${e.note} ${e.logDate}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [expenses, category, query]);

  if (!open) return null;

  const totalSpent = monthExpenses
    .filter((e) => e.entryType === "expense")
    .reduce((acc, e) => acc + e.amount, 0);
  const totalSaved = monthExpenses
    .filter((e) => e.entryType === "saving")
    .reduce((acc, e) => acc + e.amount, 0);
  const remaining = Math.max(0, monthlyBudget - totalSpent);

  const numericHealth = health.filter(
    (h) => Number.isFinite(Number(h.weightKg)) && Number(h.weightKg) > 20
  );
  const latestW = numericHealth[0] ? Number(numericHealth[0].weightKg) : null;
  const oldestW =
    numericHealth.length > 1
      ? Number(numericHealth[numericHealth.length - 1].weightKg)
      : null;
  const weightDelta =
    latestW !== null && oldestW !== null ? latestW - oldestW : null;

  function exportCsv() {
    const headers = ["Date", "Type", "Category", "Title", "Amount(INR)", "Note"];
    const rows = filteredExpenses.map((e) => [
      e.logDate,
      e.entryType,
      e.category,
      `"${(e.title || "").replaceAll('"', '""')}"`,
      String(e.amount),
      `"${(e.note || "").replaceAll('"', '""')}"`,
    ]);
    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `universe-ledger-${currentMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredExpenses.length} entries to CSV!`);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-stretch sm:justify-end"
      onClick={onClose}
    >
      <div
        className="surface-card animate-fade-up flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border-l border-[var(--border-hairline)] sm:h-full sm:max-h-none sm:max-w-lg sm:rounded-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-widest text-amber-400">
              Full Ledger · {currentMonth}
            </p>
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              Budget &amp; Weight History
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {ledgerTab === "expenses" && (
              <button
                type="button"
                onClick={exportCsv}
                className="pressable surface-elevated inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-emerald-400"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="pressable surface-elevated rounded-xl p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2 border-b border-[var(--border-hairline)] px-5 py-3 text-xs">
          <div className="surface-elevated rounded-2xl p-2.5">
            <p className="text-[10px] text-[var(--text-muted)]">Month Spend</p>
            <p className="mt-0.5 font-extrabold text-amber-400">
              ₹{totalSpent.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="surface-elevated rounded-2xl p-2.5">
            <p className="text-[10px] text-[var(--text-muted)]">Remaining</p>
            <p className="mt-0.5 font-extrabold text-emerald-400">
              ₹{remaining.toLocaleString("en-IN")}
            </p>
          </div>
          <div className="surface-elevated rounded-2xl p-2.5">
            <p className="text-[10px] text-[var(--text-muted)]">Saved / SIP</p>
            <p className="mt-0.5 font-extrabold text-sky-400">
              ₹{totalSaved.toLocaleString("en-IN")}
            </p>
          </div>
        </div>

        {/* Tab Switch */}
        <div className="flex gap-2 px-5 pt-3">
          <button
            type="button"
            onClick={() => setLedgerTab("expenses")}
            className={cn(
              "pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition",
              ledgerTab === "expenses"
                ? "bg-amber-400 text-zinc-950"
                : "surface-elevated text-[var(--text-secondary)]"
            )}
          >
            <Wallet className="h-3.5 w-3.5" /> Expenses ({expenses.length})
          </button>
          <button
            type="button"
            onClick={() => setLedgerTab("weight")}
            className={cn(
              "pressable inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition",
              ledgerTab === "weight"
                ? "bg-emerald-400 text-zinc-950"
                : "surface-elevated text-[var(--text-secondary)]"
            )}
          >
            <Scale className="h-3.5 w-3.5" /> Weight ({health.length})
          </button>
        </div>

        {ledgerTab === "expenses" ? (
          <div className="flex min-h-0 flex-1 flex-col gap-3 px-5 py-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search item, category, or date..."
                className="surface-elevated w-full rounded-xl py-2 pl-9 pr-3 text-xs text-[var(--text-primary)] focus:outline-none"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {EXPENSE_CATS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={cn(
                    "pressable shrink-0 rounded-full px-3 py-1 text-[10px] font-bold capitalize",
                    category === cat
                      ? "bg-amber-400 text-zinc-950"
                      : "surface-elevated text-[var(--text-secondary)]"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
              {filteredExpenses.length === 0 ? (
                <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                  No matching transactions found.
                </p>
              ) : (
                filteredExpenses.map((ex) => (
                  <div
                    key={ex.id}
                    className="surface-elevated flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-bold text-[var(--text-primary)]">
                        {ex.title}
                      </p>
                      <p className="text-[10px] text-[var(--text-muted)]">
                        {ex.logDate} ·{" "}
                        <span className="capitalize">{ex.category}</span>
                        {ex.note ? ` · ${ex.note}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span
                        className={cn(
                          "font-extrabold",
                          ex.entryType === "saving"
                            ? "text-emerald-400"
                            : "text-amber-400"
                        )}
                      >
                        {ex.entryType === "saving" ? "+" : "-"}₹
                        {ex.amount.toLocaleString("en-IN")}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDelete("expense", ex.id)}
                        className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-400"
                        aria-label="Delete expense"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-3">
            <div className="surface-elevated flex items-center justify-between rounded-2xl p-3.5 text-xs">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                  Goal: {targetWeightKg} kg
                </p>
                <p className="mt-0.5 text-lg font-extrabold text-emerald-400">
                  {latestW !== null ? `${latestW} kg` : "No check-ins yet"}
                </p>
              </div>
              {weightDelta !== null && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold",
                    weightDelta <= 0
                      ? "bg-emerald-500/15 text-emerald-300"
                      : "bg-amber-500/15 text-amber-300"
                  )}
                >
                  {weightDelta <= 0 ? (
                    <TrendingDown className="h-3.5 w-3.5" />
                  ) : (
                    <TrendingUp className="h-3.5 w-3.5" />
                  )}
                  {weightDelta > 0 ? "+" : ""}
                  {weightDelta.toFixed(1)} kg
                </span>
              )}
            </div>

            {health.length === 0 ? (
              <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                Log your first weight &amp; steps check-in to start tracking.
              </p>
            ) : (
              health.map((item) => (
                <div
                  key={item.id}
                  className="surface-elevated flex items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-[var(--text-primary)]">
                      {item.weightKg ? `${item.weightKg} kg` : "Fitness Log"}
                      {item.steps > 0 && (
                        <span className="ml-2 text-[11px] font-semibold text-sky-400">
                          {item.steps.toLocaleString("en-IN")} steps
                        </span>
                      )}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {item.logDate}
                      {item.note ? ` · ${item.note}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDelete("health", item.id)}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-rose-400"
                    aria-label="Delete weight log"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
