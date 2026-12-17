import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const CATEGORY_META: Record<
  string,
  { label: string; color: string; badgeClass: string }
> = {
  cricket: {
    label: "Cricket",
    color: "#38bdf8",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  kabaddi: {
    label: "Kabaddi",
    color: "#fb923c",
    badgeClass: "bg-orange-500/15 text-orange-300 border-orange-500/30",
  },
  football: {
    label: "Football",
    color: "#a78bfa",
    badgeClass: "bg-violet-500/15 text-violet-300 border-violet-500/30",
  },
  tollywood: {
    label: "Tollywood",
    color: "#f43f5e",
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  politics: {
    label: "Politics & Civic",
    color: "#ef4444",
    badgeClass: "bg-red-500/15 text-red-300 border-red-500/30",
  },
  tech: {
    label: "Tech & Teaching",
    color: "#10b981",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  local: {
    label: "Local Radar",
    color: "#f59e0b",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  custom: {
    label: "Custom",
    color: "#94a3b8",
    badgeClass: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
};

export function formatRelativeDate(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHrs = Math.floor(diffMins / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
