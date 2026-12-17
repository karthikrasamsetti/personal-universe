"use client";

import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

export function ActivityHeatmap({
  activeDates,
}: {
  activeDates: Array<{ date: string; count: number }>;
}) {
  const countMap = new Map(activeDates.map((d) => [d.date, d.count]));
  const days: Array<{ date: string; count: number; label: string }> = [];

  for (let i = 29; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const key = dt.toISOString().slice(0, 10);
    days.push({
      date: key,
      count: countMap.get(key) ?? 0,
      label: dt.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    });
  }

  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    if (days[i].count > 0) streak++;
    else if (i < days.length - 1) break;
  }

  const totalActions = days.reduce((acc, d) => acc + d.count, 0);

  return (
    <section className="surface-card rounded-3xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Flame className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            30-Day Activity
          </h2>
        </div>
        <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
          {streak}d streak · {totalActions} actions
        </span>
      </div>

      <div className="grid grid-cols-10 gap-1.5">
        {days.map((d) => (
          <div
            key={d.date}
            title={`${d.label}: ${d.count} actions`}
            className={cn(
              "aspect-square rounded-md border border-[var(--border-hairline)] transition",
              d.count === 0
                ? "bg-white/[0.03]"
                : d.count === 1
                  ? "bg-amber-400/35"
                  : d.count === 2
                    ? "bg-amber-400/65"
                    : "bg-amber-400"
            )}
          />
        ))}
      </div>

      <p className="mt-2.5 text-[10px] text-[var(--text-muted)]">
        Combines Daily Rituals, Studio Notes, and Journey Milestones over the
        last 30 days.
      </p>
    </section>
  );
}
