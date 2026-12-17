"use client";

import { useState } from "react";
import Link from "next/link";
import { Network, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

type GraphNode = {
  id: string;
  label: string;
  kind: "vault" | "post" | "journey" | "watchlist";
  href: string;
  category: string;
  x: number;
  y: number;
};

type GraphEdge = {
  from: string;
  to: string;
};

const KIND_COLOR: Record<GraphNode["kind"], string> = {
  vault: "#f59e0b",
  post: "#34d399",
  journey: "#38bdf8",
  watchlist: "#f43f5e",
};

export function KnowledgeGraphClient({
  nodes,
  edges,
}: {
  nodes: GraphNode[];
  edges: GraphEdge[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(
    nodes[0]?.id ?? null
  );
  const [filterKind, setFilterKind] = useState<string>("all");

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const visibleNodes =
    filterKind === "all" ? nodes : nodes.filter((n) => n.kind === filterKind);
  const visibleSet = new Set(visibleNodes.map((n) => n.id));
  const selected = selectedId ? nodeMap.get(selectedId) : null;

  return (
    <div className="space-y-6">
      <div className="surface-card flex flex-col justify-between gap-4 rounded-3xl p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
            Visual Second Brain
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
            Universe{" "}
            <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
              Knowledge Graph
            </span>
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Interactive map of how your Interest Vaults, Studio Notes, Journey
            Milestones, and Watchlist items connect.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {["all", "vault", "post", "journey", "watchlist"].map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setFilterKind(k)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition",
                filterKind === k
                  ? "border-amber-400 bg-amber-400 text-zinc-950"
                  : "surface-elevated text-[var(--text-secondary)]"
              )}
            >
              {k}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* SVG Constellation */}
        <div className="surface-card overflow-hidden rounded-3xl p-4 lg:col-span-8">
          <svg
            viewBox="0 0 800 500"
            className="h-[420px] w-full rounded-2xl bg-black/25"
          >
            {/* Center Hub */}
            <circle
              cx="400"
              cy="250"
              r="22"
              fill="#f59e0b"
              fillOpacity="0.2"
              stroke="#f59e0b"
              strokeWidth="2"
            />
            <text
              x="400"
              y="254"
              textAnchor="middle"
              fill="#fafafa"
              fontSize="10"
              fontWeight="700"
            >
              YOU
            </text>

            {/* Hub Spokes */}
            {visibleNodes.map((n) => (
              <line
                key={`hub-${n.id}`}
                x1="400"
                y1="250"
                x2={n.x}
                y2={n.y}
                stroke="rgba(255,255,255,0.06)"
                strokeWidth="1"
              />
            ))}

            {/* Cross Links */}
            {edges.map((e, idx) => {
              if (!visibleSet.has(e.from) || !visibleSet.has(e.to)) return null;
              const a = nodeMap.get(e.from);
              const b = nodeMap.get(e.to);
              if (!a || !b) return null;
              return (
                <line
                  key={idx}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="#34d399"
                  strokeOpacity="0.45"
                  strokeWidth="1.5"
                />
              );
            })}

            {/* Nodes */}
            {visibleNodes.map((n) => {
              const isSelected = n.id === selectedId;
              const fill = KIND_COLOR[n.kind];
              return (
                <g
                  key={n.id}
                  onClick={() => setSelectedId(n.id)}
                  className="cursor-pointer"
                >
                  <circle
                    cx={n.x}
                    cy={n.y}
                    r={isSelected ? 13 : 9}
                    fill={fill}
                    fillOpacity={isSelected ? 0.95 : 0.75}
                    stroke="#ffffff"
                    strokeWidth={isSelected ? 2 : 0.8}
                  />
                  <text
                    x={n.x}
                    y={n.y + 20}
                    textAnchor="middle"
                    fill="#e4e4e7"
                    fontSize="9.5"
                    fontWeight={isSelected ? "700" : "500"}
                  >
                    {n.label.length > 18 ? `${n.label.slice(0, 16)}…` : n.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node Inspector */}
        <aside className="surface-card flex flex-col justify-between rounded-3xl p-6 lg:col-span-4">
          {selected ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Network className="h-4 w-4 text-amber-400" />
                <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                  {selected.kind} · {selected.category}
                </span>
              </div>
              <h2 className="text-xl font-bold text-[var(--text-primary)]">
                {selected.label}
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Click any node in the constellation to inspect its category and
                jump directly to its workspace view.
              </p>
              <Link
                href={selected.href}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-400 px-4 py-2.5 text-xs font-bold text-zinc-950"
              >
                Open {selected.kind} <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Select a node to inspect.
            </p>
          )}

          <div className="mt-6 space-y-2 border-t border-[var(--border-hairline)] pt-4 text-xs">
            <p className="font-bold text-[var(--text-primary)]">Legend</p>
            <div className="grid grid-cols-2 gap-2 text-[11px] text-[var(--text-secondary)]">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Vaults
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                Studio Notes
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                Journey
              </span>
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Watchlist
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
