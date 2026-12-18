"use client";

import { useState } from "react";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export type CountdownEvent = {
  id: string;
  title: string;
  category: string;
  targetDate: string;
  venueOrNote: string;
};

function getDaysLeft(dateStr: string): string {
  const target = new Date(`${dateStr}T00:00:00`);
  const diff = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (Number.isNaN(diff)) return "Soon";
  if (diff === 0) return "Today";
  if (diff < 0) return `${Math.abs(diff)}d ago`;
  return `${diff}d left`;
}

function formatDateOffset(daysAhead: number): string {
  const target = new Date();
  target.setDate(target.getDate() + daysAhead);
  return target.toISOString().slice(0, 10);
}

const COUNTDOWN_PRESETS = [
  { title: "Team India Cricket Series", category: "cricket", daysAhead: 7 },
  { title: "Mumbai Indians IPL Matchday", category: "cricket", daysAhead: 14 },
  { title: "Pro Kabaddi League Fixture", category: "kabaddi", daysAhead: 10 },
  { title: "FC Barcelona Matchday", category: "football", daysAhead: 4 },
  { title: "Pawan Kalyan Theatrical Event", category: "tollywood", daysAhead: 30 },
];

export function CountdownWidget({
  initialEvents,
}: {
  initialEvents: CountdownEvent[];
}) {
  const [events, setEvents] = useState<CountdownEvent[]>(initialEvents);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [targetDate, setTargetDate] = useState("2027-01-15");
  const [category, setCategory] = useState("tollywood");

  async function handleQuickPreset(preset: {
    title: string;
    category: string;
    daysAhead: number;
  }) {
    const dt = formatDateOffset(preset.daysAhead);
    const res = await fetch("/api/countdowns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: preset.title,
        targetDate: dt,
        category: preset.category,
      }),
    });
    const data = await res.json();
    if (data.event) {
      setEvents([...events, data.event]);
      toast.success(`Added countdown: ${preset.title}`);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const res = await fetch("/api/countdowns", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: title.trim(), targetDate, category }),
    });
    const data = await res.json();
    if (data.event) {
      setEvents([...events, data.event]);
      setTitle("");
      setAdding(false);
      toast.success("Countdown added!");
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/countdowns?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setEvents(events.filter((e) => e.id !== id));
  }

  return (
    <section className="surface-card rounded-3xl p-5">
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarClock className="h-4 w-4 text-amber-400" />
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Match &amp; Movie Countdowns
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setAdding(!adding)}
          className="text-xs font-semibold text-amber-400 hover:underline"
        >
          <Plus className="inline h-3.5 w-3.5" /> Add
        </button>
      </div>

      {adding && (
        <form onSubmit={handleAdd} className="mb-3 space-y-2">
          <div className="flex flex-wrap gap-1 pb-1">
            {COUNTDOWN_PRESETS.map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => handleQuickPreset(p)}
                className="surface-elevated rounded-full px-2.5 py-0.5 text-[10px] font-semibold text-amber-400 hover:border-amber-400/50"
              >
                + {p.title}
              </button>
            ))}
          </div>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Event or movie name"
            className="surface-elevated w-full rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)]"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="surface-elevated flex-1 rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-primary)]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="surface-elevated rounded-xl px-2 py-1.5 text-xs text-[var(--text-primary)]"
            >
              <option value="tollywood">Tollywood</option>
              <option value="cricket">Cricket</option>
              <option value="football">Football</option>
              <option value="kabaddi">Kabaddi</option>
              <option value="personal">Personal</option>
            </select>
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        {events.map((ev) => (
          <div
            key={ev.id}
            className="surface-elevated flex items-center justify-between gap-2 rounded-2xl p-3"
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                {ev.title}
              </p>
              <p className="truncate text-[10px] text-[var(--text-muted)]">
                {ev.category} · {ev.venueOrNote || ev.targetDate}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-400">
                {getDaysLeft(ev.targetDate)}
              </span>
              <button
                type="button"
                onClick={() => handleDelete(ev.id)}
                className="text-[var(--text-muted)] hover:text-rose-400"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
