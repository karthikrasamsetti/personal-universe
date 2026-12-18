"use client";

import { useState } from "react";
import { MapPin, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export type LocalSpot = {
  id: string;
  name: string;
  area: string;
  category: string;
  notes: string;
  rating: number;
  visited: boolean;
};

export function LocalSpotsWidget({
  initialSpots,
}: {
  initialSpots: LocalSpot[];
}) {
  const [spots, setSpots] = useState<LocalSpot[]>(initialSpots);
  const [filterCat, setFilterCat] = useState<string>("all");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [area, setArea] = useState("Kakinada");
  const [category, setCategory] = useState("food");
  const [notes, setNotes] = useState("");

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch("/api/spots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        area,
        category,
        notes,
        rating: 5,
      }),
    });
    const data = await res.json();
    if (data.spot) {
      setSpots([data.spot, ...spots]);
      setName("");
      setNotes("");
      setAdding(false);
      toast.success("Added to Kakinada Local Guide!");
    }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/spots?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    setSpots(spots.filter((s) => s.id !== id));
  }

  return (
    <section className="surface-card rounded-3xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-amber-400" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Kakinada &amp; AP Local Spots Guide
          </h2>
        </div>
        <button
          type="button"
          onClick={() => setAdding(!adding)}
          className="surface-elevated inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-amber-400"
        >
          <Plus className="h-3.5 w-3.5" /> Add Place
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleAdd}
          className="surface-elevated mb-4 space-y-2.5 rounded-2xl p-4"
        >
          <div className="grid gap-2 sm:grid-cols-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Place name"
              className="surface-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              placeholder="Area (e.g. Uppada)"
              className="surface-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="surface-card rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            >
              <option value="food">Food</option>
              <option value="nature">Nature / Beach</option>
              <option value="hangout">Hangout</option>
              <option value="civic">Civic</option>
              <option value="travel">Travel</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Why you like it or what to try..."
              className="surface-card flex-1 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)]"
            />
            <button
              type="submit"
              className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
            >
              Save
            </button>
          </div>
        </form>
      )}

      <div className="mb-4 flex flex-wrap gap-1.5">
        {["all", "food", "nature", "hangout", "civic", "travel"].map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] font-semibold capitalize transition",
              filterCat === cat
                ? "border-amber-400 bg-amber-400 text-zinc-950"
                : "surface-elevated text-[var(--text-secondary)]"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {spots
          .filter((s) => filterCat === "all" || s.category === filterCat)
          .map((s) => (
          <div
            key={s.id}
            className="surface-elevated flex flex-col justify-between rounded-2xl p-4"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase text-amber-400">
                    {s.category} · {s.area}
                  </span>
                  <h3 className="mt-0.5 text-sm font-bold text-[var(--text-primary)]">
                    {s.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(s.id)}
                  className="text-[var(--text-muted)] hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              {s.notes && (
                <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
                  {s.notes}
                </p>
              )}
            </div>
            <div className="mt-3 flex items-center gap-0.5">
              {Array.from({ length: s.rating }).map((_, idx) => (
                <Star
                  key={idx}
                  className="h-3 w-3 fill-amber-400 text-amber-400"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
