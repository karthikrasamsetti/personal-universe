"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  Bell,
  Smartphone,
  Copy,
  KeyRound,
  Scale,
  Wallet,
  Activity,
  RefreshCw,
  Database,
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
  targetWeightKg?: string;
  monthlyBudget?: number;
  webhookSecret?: string;
};

export function SettingsClient({ initialPrefs }: { initialPrefs: Prefs }) {
  const router = useRouter();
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
  const [targetWeightKg, setTargetWeightKg] = useState(
    initialPrefs.targetWeightKg ?? "72"
  );
  const [monthlyBudget, setMonthlyBudget] = useState(
    initialPrefs.monthlyBudget ?? 25000
  );
  const [webhookSecret, setWebhookSecret] = useState(
    initialPrefs.webhookSecret ?? ""
  );
  const [showSecret, setShowSecret] = useState(false);
  const [notifStatus, setNotifStatus] = useState("default");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [backingUp, setBackingUp] = useState(false);
  const [cloudUrl, setCloudUrl] = useState<string | null>(null);
  const [healthTelemetry, setHealthTelemetry] = useState<{
    ok: boolean;
    database?: { status: string; latencyMs: number };
    architecture?: {
      framework: string;
      cacheTags: string[];
      schedule: string;
      pushSubscriberCount: number;
    };
  } | null>(null);
  const [resourceUsage, setResourceUsage] = useState<{
    neon: { usedMb: number; limitMb: number; usedPct: number };
    images: {
      vercelBlobCount: number;
      externalUrlCount: number;
      localStaticCount: number;
      blobSoftCap: number;
    };
    ai: { enabled: boolean; requestsToday: number; dailyLimit: number };
    tables: Record<string, number>;
  } | null>(null);
  const [pruning, setPruning] = useState(false);
  const [revalidating, setRevalidating] = useState(false);
  const [autoAdaptTheme, setAutoAdaptTheme] = useState(false);

  async function refreshTelemetry() {
    try {
      const [hRes, rRes] = await Promise.all([
        fetch("/api/health", { cache: "no-store" }),
        fetch("/api/resources", { cache: "no-store" }),
      ]);
      if (hRes.ok) {
        setHealthTelemetry(await hRes.json());
      }
      if (rRes.ok) {
        setResourceUsage(await rRes.json());
      }
    } catch {
      // ignore
    }
  }

  async function handlePruneOldArticles() {
    setPruning(true);
    try {
      const res = await fetch("/api/resources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "prune-old-news" }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(
          `Cleaned ${data.prunedNews} news, ${data.prunedTech} tech & ${data.prunedJobs ?? 0} unsaved jobs!`
        );
        await refreshTelemetry();
        router.refresh();
      }
    } finally {
      setPruning(false);
    }
  }

  useEffect(() => {
    const t = window.setTimeout(() => {
      if (typeof window !== "undefined" && "Notification" in window) {
        setNotifStatus(Notification.permission);
      }
      if (typeof window !== "undefined") {
        setAutoAdaptTheme(
          window.localStorage.getItem("universe-auto-theme") === "1"
        );
      }
      void refreshTelemetry();
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  async function handleFlushCaches() {
    setRevalidating(true);
    try {
      const res = await fetch("/api/cache/revalidate", { method: "POST" });
      if (res.ok) {
        toast.success("All Next.js cache tags invalidated & warmed!");
        router.refresh();
        await refreshTelemetry();
      } else {
        toast.error("Failed to revalidate caches");
      }
    } finally {
      setRevalidating(false);
    }
  }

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
          targetWeightKg: targetWeightKg.trim() || "72",
          monthlyBudget: Number(monthlyBudget) || 25000,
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

  function urlBase64ToUint8Array(base64String: string) {
    const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
    const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  async function subscribeBrowserToWebPush(reg: ServiceWorkerRegistration) {
    if (!("PushManager" in window)) return false;
    try {
      const keyRes = await fetch("/api/notifications/subscribe");
      if (!keyRes.ok) return false;
      const { publicKey } = (await keyRes.json()) as { publicKey?: string };
      if (!publicKey) return false;

      let sub = await reg.pushManager.getSubscription();
      if (!sub) {
        sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }
      const subJson = sub.toJSON();
      if (subJson.endpoint && subJson.keys?.p256dh && subJson.keys?.auth) {
        const saveRes = await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            endpoint: subJson.endpoint,
            keys: {
              p256dh: subJson.keys.p256dh,
              auth: subJson.keys.auth,
            },
          }),
        });
        return saveRes.ok;
      }
    } catch (err) {
      console.warn("[WebPush] Browser subscription skipped:", err);
    }
    return false;
  }

  async function handleEnableNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.info("Notifications are not supported in this browser.");
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifStatus(perm);
    if (perm === "granted") {
      let pushSaved = false;
      if ("serviceWorker" in navigator) {
        const reg = await navigator.serviceWorker.ready;
        pushSaved = await subscribeBrowserToWebPush(reg);
        await reg.showNotification("Personal Universe Alerts Enabled", {
          body: pushSaved
            ? "Server Web Push active! Daily sync & alerts ready on Nothing Phone (2a)."
            : "Local PWA notifications ready on Nothing Phone (2a)!",
          icon: "/images/icon-192.png",
        });
      }
      toast.success(
        pushSaved
          ? "Web Push subscribed & mobile alerts enabled!"
          : "Mobile notifications enabled!"
      );
    } else {
      toast.info("Notifications permission declined.");
    }
  }

  async function handleSendTestNotification() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") {
      await handleEnableNotifications();
      return;
    }
    try {
      const pushRes = await fetch("/api/notifications/subscribe", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Daily Pulse & Habit Check-In",
          body: "Server Web Push test! Tap to speak your day (weight, spend ₹, or QA learning).",
          url: "/pulse?capture=voice",
        }),
      });
      if (pushRes.ok) {
        const result = (await pushRes.json()) as { sent?: number; total?: number };
        if ((result.sent ?? 0) > 0) {
          toast.success(`Server Web Push delivered to ${result.sent} device(s)!`);
          return;
        }
      }
    } catch {
      // Fallback to local service worker notification below
    }

    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification("Daily Pulse & Habit Check-In", {
        body: "Tap to speak your day (weight, spend ₹, or QA learning)!",
        icon: "/images/icon-192.png",
        data: { url: "/pulse?capture=voice" },
      });
      toast.success("Test notification sent!");
    }
  }

  async function handleGenerateWebhookToken() {
    const res = await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ regenerateWebhookSecret: true }),
    });
    const data = await res.json();
    if (res.ok && data.preferences?.webhookSecret) {
      setWebhookSecret(data.preferences.webhookSecret);
      setShowSecret(true);
      toast.success("New secure Mobile Webhook token generated!");
    }
  }

  return (
    <div className="w-full min-w-0 max-w-2xl space-y-6">
      <div className="surface-card rounded-3xl p-4 sm:p-6">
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
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { id: "obsidian", label: "Obsidian Ink" },
              { id: "nothing", label: "Nothing Dot" },
              { id: "saffron", label: "Saffron Cobalt" },
              { id: "daylight", label: "Warm Daylight" },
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
          <label className="mt-3 flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[var(--text-secondary)]">
              Auto-Adapt Theme Palette Daily (prevents UI fatigue)
            </span>
            <input
              type="checkbox"
              checked={autoAdaptTheme}
              onChange={(e) => {
                const next = e.target.checked;
                setAutoAdaptTheme(next);
                window.localStorage.setItem(
                  "universe-auto-theme",
                  next ? "1" : "0"
                );
                toast.success(
                  next
                    ? "Daily Auto-Adaptive palette enabled!"
                    : "Manual theme locked."
                );
              }}
              className="h-4 w-4 accent-amber-400"
            />
          </label>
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Scale className="h-3.5 w-3.5 text-emerald-400" />
              Target Weight Goal (kg)
            </label>
            <input
              type="text"
              value={targetWeightKg}
              onChange={(e) => setTargetWeightKg(e.target.value)}
              className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
          </div>
          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
              <Wallet className="h-3.5 w-3.5 text-amber-400" />
              Monthly Budget Cap (₹)
            </label>
            <input
              type="number"
              min={500}
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(Number(e.target.value))}
              className="surface-elevated w-full rounded-xl px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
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

      {/* Mobile Notifications (Nothing Phone 2a / PWA) */}
      <section className="surface-card space-y-4 rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Mobile Push &amp; Daily Alerts
            </h2>
          </div>
          <span className="surface-elevated rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-400">
            Status: {notifStatus}
          </span>
        </div>
        <p className="text-xs text-[var(--text-secondary)]">
          Install this app via Chrome on your Nothing Phone (2a) to receive native
          PWA notifications &amp; quick-launch into Voice Capture.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleEnableNotifications}
            className="rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
          >
            Enable Mobile Notifications
          </button>
          <button
            type="button"
            onClick={handleSendTestNotification}
            className="surface-elevated rounded-xl px-4 py-2 text-xs font-semibold text-emerald-400"
          >
            Send Test Notification
          </button>
        </div>
      </section>

      {/* Nothing Phone (2a) Gestures, Secure Mobile Webhook & Connected Apps */}
      <section className="surface-card space-y-4 rounded-3xl p-6">
        <div className="flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-sky-400" />
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Nothing Phone (2a) Gestures &amp; Connected Apps
          </h2>
        </div>

        <div className="surface-elevated space-y-2 rounded-2xl p-4 text-xs text-[var(--text-secondary)]">
          <p className="font-bold text-[var(--text-primary)]">
            Our Own Native Floating App — Universe Popup (.apk) for Nothing Phone (2a):
          </p>
          <ul className="list-disc space-y-1 pl-4">
            <li>
              <strong>True Floating Dialog Over ANY App:</strong> No third-party apps needed! Pops up a translucent Spend ₹ + Daily Note + Voice Mic card over GPay/Instagram/WhatsApp without launching Chrome.
            </li>
            <li>
              <strong>Built-In Phone Triggers:</strong> Built-in Back-Tap Detector toggle, Notification Shade Quick Tile (<em>Quick Spend &amp; Note</em>), Android Share Sheet (<em>Log to Universe</em>), and Digital Assistant / Power shortcut.
            </li>
            <li>
              <strong>30-Second Setup:</strong> Download the APK below on your Nothing Phone (2a) → Install → Generate &amp; Copy your Bearer Token below → Paste it once inside Universe Popup!
            </li>
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            <a
              href="/downloads/universe-popup.apk"
              download="universe-popup.apk"
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-400 px-3.5 py-2 text-[11px] font-bold text-zinc-950 transition hover:bg-emerald-300"
            >
              <Download className="h-3.5 w-3.5" /> Download Universe Popup APK (Android)
            </a>
            <button
              type="button"
              onClick={() => {
                if (!webhookSecret) {
                  toast.info("Click Generate Token below first!");
                  return;
                }
                const origin = window.location.origin;
                const payload = {
                  version: 72,
                  categories: [
                    {
                      id: "universe-quick-cat",
                      name: "Personal Universe",
                      shortcuts: [
                        {
                          id: "pu-spend-popup",
                          name: "Quick Spend ₹ Popup",
                          method: "POST",
                          url: `${origin}/api/capture/external`,
                          headers: [
                            { key: "Authorization", value: `Bearer ${webhookSecret}` },
                            { key: "Content-Type", value: "application/json" },
                          ],
                          bodyContent: '{"transcript":"{pu_spend_var}"}',
                          requestBodyType: "custom_text",
                        },
                        {
                          id: "pu-note-popup",
                          name: "Quick Daily Note Popup",
                          method: "POST",
                          url: `${origin}/api/capture/external`,
                          headers: [
                            { key: "Authorization", value: `Bearer ${webhookSecret}` },
                            { key: "Content-Type", value: "application/json" },
                          ],
                          bodyContent: '{"transcript":"{pu_note_var}"}',
                          requestBodyType: "custom_text",
                        },
                      ],
                    },
                  ],
                  variables: [
                    {
                      id: "pu_spend_var",
                      key: "pu_spend_var",
                      type: "text",
                      title: "Spend ₹ & Item (e.g. 120 tea)",
                      askForEachTime: true,
                    },
                    {
                      id: "pu_note_var",
                      key: "pu_note_var",
                      type: "text",
                      title: "Daily Note / QA Learning",
                      askForEachTime: true,
                    },
                  ],
                };
                const blob = new Blob([JSON.stringify(payload, null, 2)], {
                  type: "application/json",
                });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "nothing-universe-http-shortcuts.json";
                a.click();
                URL.revokeObjectURL(url);
                toast.success("Downloaded HTTP Shortcuts popup preset!");
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-[11px] font-bold text-zinc-950"
            >
              <Download className="h-3.5 w-3.5" /> Download Floating Popup Preset (.json)
            </button>
            <button
              type="button"
              onClick={async () => {
                const res = await fetch("/api/notifications/digest", {
                  method: "POST",
                });
                const data = await res.json();
                if (res.ok) {
                  toast.success(
                    `Night Digest sent to ${data.sent ?? 0} device(s) · Today: ₹${data.todaySpent ?? 0}`
                  );
                } else {
                  toast.error("Failed to trigger digest push");
                }
              }}
              className="surface-card inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-[11px] font-semibold text-emerald-400"
            >
              <Bell className="h-3.5 w-3.5" /> Send Night Budget &amp; Notes Digest Push
            </button>
          </div>
        </div>

        <div className="surface-elevated space-y-3 rounded-2xl p-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-amber-400">
              <KeyRound className="h-3.5 w-3.5" />
              Secure External Capture Webhook (Bearer Auth)
            </span>
            <button
              type="button"
              onClick={handleGenerateWebhookToken}
              className="surface-card rounded-lg px-2.5 py-1 text-[11px] font-semibold text-sky-400"
            >
              {webhookSecret ? "Regenerate Token" : "Generate Token"}
            </button>
          </div>
          {webhookSecret ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 rounded-xl bg-black/30 px-3 py-2 font-mono text-[11px]">
                <span className="truncate text-emerald-300">
                  {showSecret ? webhookSecret : "pu_••••••••••••••••••••"}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSecret((s) => !s)}
                    className="text-amber-400 underline"
                  >
                    {showSecret ? "Hide" : "Reveal"}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(webhookSecret);
                      toast.success("Webhook token copied!");
                    }}
                    className="inline-flex items-center gap-1 text-sky-400"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">
                POST JSON <code>{`{ "transcript": "weight 74kg, spent 120 tea" }`}</code>{" "}
                to <code>/api/capture/external</code> with{" "}
                <code>Authorization: Bearer &lt;token&gt;</code> from Tasker/Shortcuts.
              </p>
            </div>
          ) : (
            <p className="text-[11px] text-[var(--text-muted)]">
              Click <strong>Generate Token</strong> to connect Android automation
              apps securely.
            </p>
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-bold text-[var(--text-primary)]">
            Connected Daily Apps Quick Launcher
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { name: "YouTube", url: "https://m.youtube.com" },
              { name: "Gmail", url: "https://mail.google.com" },
              { name: "Google Keep", url: "https://keep.google.com" },
              { name: "Calendar", url: "https://calendar.google.com" },
              { name: "Cricbuzz", url: "https://www.cricbuzz.com" },
              { name: "JioHotstar", url: "https://www.hotstar.com" },
              { name: "LinkedIn", url: "https://www.linkedin.com/in/karthik-rasamsetti" },
              { name: "Portfolio", url: "https://karthikrasamsetti.github.io" },
              { name: "GitHub", url: "https://github.com/karthikrasamsetti" },
            ].map((app) => (
              <a
                key={app.name}
                href={app.url}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-elevated flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-amber-400/50"
              >
                {app.name}
                <ExternalLink className="h-3 w-3 text-[var(--text-muted)]" />
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Software Architecture, Latency & Cache Telemetry */}
      <section className="surface-card space-y-4 rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-emerald-400" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              System Architecture, Speed &amp; Cache Telemetry
            </h2>
          </div>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase",
              healthTelemetry?.ok
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-amber-500/15 text-amber-400"
            )}
          >
            {healthTelemetry?.ok
              ? `DB ${healthTelemetry.database?.latencyMs ?? 0}ms · Online`
              : "Checking..."}
          </span>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="surface-elevated rounded-2xl p-3">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
              Neon Postgres Ping
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-sm font-extrabold text-[var(--text-primary)]">
              <Database className="h-3.5 w-3.5 text-sky-400" />
              {healthTelemetry?.database ? `${healthTelemetry.database.latencyMs} ms` : "--"}
            </p>
          </div>
          <div className="surface-elevated rounded-2xl p-3">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
              Active Cache Layers
            </p>
            <p className="mt-1 text-sm font-extrabold text-[var(--text-primary)]">
              {healthTelemetry?.architecture?.cacheTags.length ?? 10} Next.js Tags
            </p>
          </div>
          <div className="surface-elevated rounded-2xl p-3">
            <p className="text-[10px] font-bold uppercase text-[var(--text-muted)]">
              Web Push Devices
            </p>
            <p className="mt-1 text-sm font-extrabold text-[var(--text-primary)]">
              {healthTelemetry?.architecture?.pushSubscriberCount ?? 0} Registered
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={revalidating}
            onClick={handleFlushCaches}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-zinc-950 disabled:opacity-60"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", revalidating && "animate-spin")} />
            {revalidating ? "Revalidating..." : "Flush & Warm Caches"}
          </button>
          <button
            type="button"
            onClick={refreshTelemetry}
            className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)]"
          >
            Ping Health Check
          </button>
          <a
            href="/api/export"
            download="personal-universe-backup.json"
            className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-sky-400"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON Backup
          </a>
        </div>
      </section>

      {/* Free-Tier Database & Image Storage Balance Monitor */}
      <section className="surface-card space-y-4 rounded-3xl p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-sky-400" />
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Free-Tier Database &amp; Image Storage Balance
            </h2>
          </div>
          {resourceUsage && (
            <span className="surface-elevated rounded-full px-2.5 py-0.5 text-[10px] font-bold text-emerald-400">
              {resourceUsage.neon.usedMb} / {resourceUsage.neon.limitMb} MB ({resourceUsage.neon.usedPct}%)
            </span>
          )}
        </div>

        {resourceUsage ? (
          <div className="space-y-4">
            <div className="surface-elevated space-y-2 rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Neon Free Postgres Storage (512 MB limit)
                </span>
                <span className="font-bold text-emerald-400">
                  {resourceUsage.neon.usedMb} MB used
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-black/30">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    resourceUsage.neon.usedPct > 75 ? "bg-amber-400" : "bg-emerald-400"
                  )}
                  style={{ width: `${Math.max(2, resourceUsage.neon.usedPct)}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="surface-elevated rounded-2xl p-3">
                <p className="text-[10px] uppercase text-[var(--text-muted)]">
                  Vercel Blob Uploads
                </p>
                <p className="mt-1 text-sm font-extrabold text-[var(--text-primary)]">
                  {resourceUsage.images.vercelBlobCount} files
                </p>
              </div>
              <div className="surface-elevated rounded-2xl p-3">
                <p className="text-[10px] uppercase text-[var(--text-muted)]">
                  External/Wiki Pics
                </p>
                <p className="mt-1 text-sm font-extrabold text-sky-400">
                  {resourceUsage.images.externalUrlCount + resourceUsage.images.localStaticCount} free
                </p>
              </div>
              <div className="surface-elevated rounded-2xl p-3">
                <p className="text-[10px] uppercase text-[var(--text-muted)]">
                  News + Tech Rows
                </p>
                <p className="mt-1 text-sm font-extrabold text-amber-400">
                  {(resourceUsage.tables.newsItems ?? 0) + (resourceUsage.tables.techArticles ?? 0)}
                </p>
              </div>
              <div className="surface-elevated rounded-2xl p-3">
                <p className="text-[10px] uppercase text-[var(--text-muted)]">
                  Vaults &amp; Spots
                </p>
                <p className="mt-1 text-sm font-extrabold text-emerald-400">
                  {resourceUsage.tables.vaults ?? 0} · {resourceUsage.tables.localSpots ?? 0}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <p className="text-[11px] text-[var(--text-muted)]">
                <strong className="text-emerald-400">Auto-Prune ON:</strong>{" "}
                Sync automatically deletes &gt;10d transient news &amp; &gt;14d unsaved jobs/tech (saved items &amp; Vaults stay safe).
              </p>
              <button
                type="button"
                disabled={pruning}
                onClick={handlePruneOldArticles}
                className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-amber-400 hover:border-amber-400/40"
              >
                <RefreshCw className={cn("h-3 w-3", pruning && "animate-spin")} />
                {pruning ? "Cleaning..." : "Prune Old News Now"}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-[var(--text-muted)]">
            Loading live Neon database size and Blob image counts...
          </p>
        )}
      </section>
    </div>
  );
}
