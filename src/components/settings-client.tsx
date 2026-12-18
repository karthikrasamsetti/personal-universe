"use client";

import { useState } from "react";
import {
  Save,
  Check,
  Loader2,
  MapPin,
  Cpu,
  Palette,
  Download,
  CloudUpload,
  ExternalLink,
  Gauge,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { AVAILABLE_MODELS } from "@/lib/ai-constants";
import { cn } from "@/lib/utils";

type Prefs = {
  displayName: string;
  defaultCity: string;
  defaultRegion: string;
  preferredModel: string;
  fastModel: string;
  themeMode: string;
  aiEnabled?: boolean;
  aiDailyLimit?: number;
  aiRequestsToday?: number;
};

export function SettingsClient({ initialPrefs }: { initialPrefs: Prefs }) {
  const [displayName, setDisplayName] = useState(initialPrefs.displayName);
  const [defaultCity, setDefaultCity] = useState(initialPrefs.defaultCity);
  const [defaultRegion, setDefaultRegion] = useState(initialPrefs.defaultRegion);
  const [preferredModel, setPreferredModel] = useState(
    initialPrefs.preferredModel
  );
  const [fastModel, setFastModel] = useState(initialPrefs.fastModel);
  const [themeMode, setThemeMode] = useState(initialPrefs.themeMode || "obsidian");
  const [aiEnabled, setAiEnabled] = useState(initialPrefs.aiEnabled ?? true);
  const [aiDailyLimit, setAiDailyLimit] = useState(initialPrefs.aiDailyLimit ?? 40);
  const [aiRequestsToday, setAiRequestsToday] = useState(
    initialPrefs.aiRequestsToday ?? 0
  );
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [cloudUrl, setCloudUrl] = useState<string | null>(null);

  async function handleCloudBackup() {
    setBackingUp(true);
    try {
      const res = await fetch("/api/export", { method: "POST" });
      const data = await res.json();
      if (res.ok && data.url) {
        setCloudUrl(data.url);
        toast.success("Cloud snapshot uploaded to Vercel Blob!");
      } else {
        toast.error(data.error ?? "Cloud snapshot failed");
      }
    } finally {
      setBackingUp(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    try {
      await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName,
          defaultCity,
          defaultRegion,
          preferredModel,
          fastModel,
          themeMode,
          aiEnabled,
          aiDailyLimit: Number(aiDailyLimit) || 40,
        }),
      });
      document.documentElement.setAttribute("data-theme", themeMode);
      setSaved(true);
      toast.success("Preferences saved!");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetQuota() {
    const res = await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resetAiQuota: true }),
    });
    if (res.ok) {
      setAiRequestsToday(0);
      toast.success("Today's AI usage counter reset!");
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="surface-card rounded-3xl p-6">
        <h1 className="text-2xl font-extrabold text-[var(--text-primary)]">
          Settings &amp; AI Gateway
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          Customize your visual theme, Kakinada/local radar, owner profile, and
          AI Gateway model routing.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="surface-card space-y-5 rounded-3xl p-6"
      >
        <div>
          <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
            <Palette className="h-3.5 w-3.5 text-amber-400" />
            Visual Theme
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: "obsidian", label: "Obsidian Ink" },
              { id: "daylight", label: "Warm Daylight" },
              { id: "saffron", label: "Saffron Cobalt" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setThemeMode(t.id);
                  document.documentElement.setAttribute("data-theme", t.id);
                }}
                className={cn(
                  "rounded-2xl border px-3 py-2.5 text-xs font-bold transition",
                  themeMode === t.id
                    ? "border-amber-400 bg-amber-400 text-zinc-950"
                    : "surface-elevated text-[var(--text-secondary)]"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
            Display Name
          </label>
          <input
            type="text"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              Default City
            </label>
            <input
              type="text"
              value={defaultCity}
              onChange={(e) => setDefaultCity(e.target.value)}
              className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Default State / Region
            </label>
            <input
              type="text"
              value={defaultRegion}
              onChange={(e) => setDefaultRegion(e.target.value)}
              className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Cpu className="h-3.5 w-3.5 text-sky-400" />
              Primary Agent &amp; RAG Model
            </label>
            <select
              value={preferredModel}
              onChange={(e) => setPreferredModel(e.target.value)}
              className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Fast Summarization Model
            </label>
            <select
              value={fastModel}
              onChange={(e) => setFastModel(e.target.value)}
              className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            >
              {AVAILABLE_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* AI Free Rate-Limit Guard */}
        <div className="surface-elevated space-y-4 rounded-2xl p-4 text-xs text-[var(--text-secondary)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-amber-400">
              <Gauge className="h-4 w-4" />
              AI Free-Tier Rate-Limit Control
            </div>
            <button
              type="button"
              onClick={() => setAiEnabled((v) => !v)}
              className={cn(
                "rounded-full px-3 py-1 text-[11px] font-bold transition",
                aiEnabled
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-rose-500/20 text-rose-300"
              )}
            >
              {aiEnabled ? "Live AI Active" : "AI Paused (SQL/RSS Mode)"}
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Daily AI Request Budget (Safe Free-Tier Cap)
              </label>
              <input
                type="number"
                min={1}
                max={500}
                value={aiDailyLimit}
                onChange={(e) => setAiDailyLimit(Number(e.target.value))}
                className="surface-card w-full rounded-xl px-3 py-2 text-xs font-bold text-[var(--text-primary)]"
              />
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] px-3 py-2">
              <div>
                <p className="text-[10px] uppercase text-[var(--text-muted)]">
                  Used Today
                </p>
                <p className="text-xs font-bold text-[var(--text-primary)]">
                  {aiRequestsToday} / {aiDailyLimit} calls
                </p>
              </div>
              <button
                type="button"
                onClick={handleResetQuota}
                className="surface-card inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-amber-400"
              >
                <RotateCcw className="h-3 w-3" /> Reset
              </button>
            </div>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-black/30">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                aiRequestsToday >= aiDailyLimit ? "bg-rose-400" : "bg-emerald-400"
              )}
              style={{
                width: `${Math.min(100, Math.round((aiRequestsToday / Math.max(1, aiDailyLimit)) * 100))}%`,
              }}
            />
          </div>

          <p className="text-[11px] text-[var(--text-muted)]">
            Free Google AI Studio (Gemini 3.5 Flash &amp; 1536-dim{" "}
            <code>gemini-embedding-001</code>) pauses cleanly and drops to SQL/RSS
            mode if disabled or when daily budget is reached.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-zinc-950"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : saved ? (
              <Check className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {saved ? "Preferences Saved" : "Save Settings"}
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCloudBackup}
              disabled={backingUp}
              className="surface-elevated inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-emerald-400 hover:border-emerald-400/50 disabled:opacity-60"
            >
              {backingUp ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CloudUpload className="h-3.5 w-3.5" />
              )}
              Cloud Snapshot
            </button>

            <a
              href="/api/export"
              className="surface-elevated inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-amber-400/50"
            >
              <Download className="h-3.5 w-3.5 text-amber-400" />
              Download JSON
            </a>
          </div>
        </div>

        {cloudUrl && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
            <span>Snapshot saved cleanly to Vercel Blob.</span>
            <a
              href={cloudUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold underline"
            >
              Open Snapshot <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}
      </form>
    </div>
  );
}
