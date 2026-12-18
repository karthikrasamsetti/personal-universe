"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  RefreshCw,
  Sparkles,
  ExternalLink,
  MapPin,
  Lightbulb,
  BookOpen,
  ArrowRight,
  LocateFixed,
  AlertCircle,
  CloudSun,
  Wind,
  Droplets,
  CheckCircle2,
  Circle,
  Plus,
  Flame,
  BookmarkCheck,
  Trophy,
  Volume2,
  Square,
  Clock,
  Send,
  LayoutGrid,
  List,
  GalleryHorizontal,
} from "lucide-react";
import { toast } from "sonner";
import { CATEGORY_META, cn, formatRelativeDate } from "@/lib/utils";
import type { BriefingHighlight } from "@/db/schema";
import type { WeatherSnapshot } from "@/lib/weather";
import { ActivityHeatmap } from "@/components/activity-heatmap";
import { MarkdownView } from "@/components/markdown-view";
import {
  CountdownWidget,
  type CountdownEvent,
} from "@/components/countdown-widget";
import {
  DailyTrackerWidget,
  type ExpenseLog,
  type HealthLog,
} from "@/components/daily-tracker-widget";

type NewsItem = {
  id: string;
  vaultId: string | null;
  category: string;
  title: string;
  source: string;
  url: string;
  imageUrl: string;
  summary: string;
  publishedAt: string | Date;
};

type Briefing = {
  id: string;
  briefingDate: string;
  location: string;
  headline: string;
  summaryMarkdown: string;
  highlights: BriefingHighlight[];
  teachingPrompt: string;
  improvementNudge: string;
};

type VaultChip = {
  id: string;
  slug: string;
  name: string;
  category: string;
  imageUrl: string;
  coverUrl: string;
};

type Habit = {
  id: string;
  title: string;
  category: string;
  targetNote: string;
};

type HabitLog = {
  id: string;
  habitId: string;
  logDate: string;
  completed: boolean;
};

type WatchItem = {
  id: string;
  title: string;
  domain: string;
  status: string;
  releaseOrDate: string;
};

export function PulseClient({
  initialNews,
  initialBriefing,
  defaultLocation,
  displayName,
  vaultStrip,
  counts,
  weather,
  initialHabits,
  initialLogs,
  initialWatchlist,
  initialCountdowns,
  initialHealth = [],
  initialExpenses = [],
  targetWeightKg = "72",
  monthlyBudget = 25000,
  activeDates,
}: {
  initialNews: NewsItem[];
  initialBriefing: Briefing | null;
  defaultLocation: string;
  displayName: string;
  vaultStrip: VaultChip[];
  counts: { vaults: number; journey: number; posts: number };
  weather: WeatherSnapshot | null;
  initialHabits: Habit[];
  initialLogs: HabitLog[];
  initialWatchlist: WatchItem[];
  initialCountdowns: CountdownEvent[];
  initialHealth?: HealthLog[];
  initialExpenses?: ExpenseLog[];
  targetWeightKg?: string;
  monthlyBudget?: number;
  activeDates: Array<{ date: string; count: number }>;
}) {
  const [news, setNews] = useState<NewsItem[]>(initialNews);
  const [briefing, setBriefing] = useState<Briefing | null>(initialBriefing);
  const [location, setLocation] = useState(defaultLocation);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSource, setSelectedSource] = useState("all");
  const [viewMode, setViewMode] = useState<"magazine" | "ticker" | "gallery">(
    "magazine"
  );
  const [timeMood, setTimeMood] = useState("Daily Mode");
  const [brokenUrls, setBrokenUrls] = useState<Record<string, boolean>>({});
  const [refreshing, setRefreshing] = useState(false);
  const [aiWarning, setAiWarning] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [focusOnly, setFocusOnly] = useState(false);
  const [readIds, setReadIds] = useState<Record<string, boolean>>({});

  function toggleAudioBriefing() {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      toast.info("Audio speech synthesis is not supported in this browser.");
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    if (!briefing) return;
    const script = [
      briefing.headline,
      briefing.summaryMarkdown.replace(/[#*_`>]/g, " "),
      briefing.teachingPrompt ? `What to teach today: ${briefing.teachingPrompt}` : "",
      briefing.improvementNudge ? `Improvement focus: ${briefing.improvementNudge}` : "",
    ]
      .filter(Boolean)
      .join(". ");
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(script);
    utterance.rate = 1.02;
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

  const [habits, setHabits] = useState<Habit[]>(initialHabits);
  const [logs, setLogs] = useState<HabitLog[]>(initialLogs);
  const [newHabitTitle, setNewHabitTitle] = useState("");
  const [addingHabit, setAddingHabit] = useState(false);
  const [dailyWinText, setDailyWinText] = useState("");
  const [savingWin, setSavingWin] = useState(false);

  // Adaptive UI time-of-day mood & saved layout + auto-fresh >8h check
  useEffect(() => {
    const id = window.setTimeout(() => {
      const hr = new Date().getHours();
      setTimeMood(
        hr >= 5 && hr < 11
          ? "Morning Focus"
          : hr >= 11 && hr < 17
            ? "Deep Work"
            : hr >= 17 && hr < 21
              ? "Evening Recap"
              : "Night Calm"
      );
      try {
        const savedLayout = window.localStorage.getItem("pu_pulse_view");
        if (
          savedLayout === "magazine" ||
          savedLayout === "ticker" ||
          savedLayout === "gallery"
        ) {
          setViewMode(savedLayout);
        }
        if (window.localStorage.getItem("pu_pulse_focus") === "1") {
          setFocusOnly(true);
        }
        const savedRead = window.localStorage.getItem("pu_read_news");
        if (savedRead) {
          const parsed = JSON.parse(savedRead) as Record<string, boolean>;
          if (parsed && typeof parsed === "object") setReadIds(parsed);
        }
      } catch {
        // ignore
      }
    }, 0);

    const newest = initialNews[0]?.publishedAt
      ? new Date(initialNews[0].publishedAt).getTime()
      : 0;
    const isStale = !newest || Date.now() - newest > 8 * 3600_000;
    try {
      if (isStale && !window.sessionStorage.getItem("pu_auto_synced")) {
        window.sessionStorage.setItem("pu_auto_synced", "1");
        handleRefreshPulse();
      }
    } catch {
      // ignore sessionStorage error
    }
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function switchViewMode(mode: "magazine" | "ticker" | "gallery") {
    setViewMode(mode);
    try {
      window.localStorage.setItem("pu_pulse_view", mode);
    } catch {
      // ignore
    }
  }

  function toggleFocusMode() {
    setFocusOnly((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("pu_pulse_focus", next ? "1" : "0");
      } catch {
        // ignore
      }
      toast.success(next ? "Focus Cockpit ON" : "Full Universe Feed restored");
      return next;
    });
  }

  function markNewsRead(id: string) {
    setReadIds((prev) => {
      if (prev[id]) return prev;
      const next = { ...prev, [id]: true };
      try {
        window.localStorage.setItem("pu_read_news", JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  }

  const todayKey = new Date().toISOString().slice(0, 10);
  const vaultMap = new Map(vaultStrip.map((v) => [v.id, v]));

  function resolveNewsMedia(item: NewsItem, index: number): string {
    const titleLower = `${item.title} ${item.summary ?? ""}`.toLowerCase();
    const keywordVault = vaultStrip.find((v) => {
      const slugWord = v.name.toLowerCase().split(/[\s&]+/)[0];
      return slugWord && titleLower.includes(slugWord);
    });
    const categoryVaults = vaultStrip.filter((v) => v.category === item.category);
    const matchedVault =
      keywordVault ??
      (item.vaultId ? vaultMap.get(item.vaultId) : undefined) ??
      (categoryVaults.length > 0
        ? categoryVaults[index % categoryVaults.length]
        : undefined);
    const fallbackImg =
      matchedVault?.coverUrl ||
      matchedVault?.imageUrl ||
      "/images/hero-universe.jpg";

    if (brokenUrls[item.id]) return fallbackImg;
    if (item.imageUrl && item.imageUrl.trim().length > 0) {
      return item.imageUrl;
    }
    return fallbackImg;
  }

  const dayNumber = Number(todayKey.slice(-2)) || 1;
  const spotlightVault =
    vaultStrip.length > 0 ? vaultStrip[dayNumber % vaultStrip.length] : null;

  async function handleLogDailyWin(e: React.FormEvent) {
    e.preventDefault();
    if (!dailyWinText.trim()) return;
    setSavingWin(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Daily Win · ${todayKey}`,
          content: dailyWinText.trim(),
          postType: "learning",
        }),
      });
      if (res.ok) {
        setDailyWinText("");
        toast.success("Daily win logged to Studio & Heatmap!");
      }
    } finally {
      setSavingWin(false);
    }
  }

  const isCompletedToday = (habitId: string) =>
    logs.some(
      (l) => l.habitId === habitId && l.logDate === todayKey && l.completed
    );

  const completedTodayCount = habits.filter((h) =>
    isCompletedToday(h.id)
  ).length;

  async function handleToggleHabit(habit: Habit) {
    const nextDone = !isCompletedToday(habit.id);
    // Optimistic update
    const logId = `${habit.id}:${todayKey}`;
    setLogs((prev) => {
      const rest = prev.filter((l) => l.id !== logId);
      return [...rest, { id: logId, habitId: habit.id, logDate: todayKey, completed: nextDone }];
    });

    const res = await fetch("/api/habits", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        habitId: habit.id,
        logDate: todayKey,
        completed: nextDone,
      }),
    });
    if (res.ok) {
      toast.success(nextDone ? `Checked off: ${habit.title}` : `Unchecked: ${habit.title}`);
    }
  }

  async function handleAddHabit(e: React.FormEvent) {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;
    const res = await fetch("/api/habits", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: newHabitTitle.trim(), category: "learning" }),
    });
    const data = await res.json();
    if (data.habit) {
      setHabits([...habits, data.habit]);
      setNewHabitTitle("");
      setAddingHabit(false);
      toast.success("Daily ritual added");
    }
  }

  async function handleRefreshPulse(overrideLocation?: string) {
    setRefreshing(true);
    setAiWarning(null);
    try {
      const res = await fetch("/api/pulse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ location: overrideLocation ?? location }),
      });
      const data = await res.json();
      if (data.news) setNews(data.news);
      if (data.briefing) setBriefing(data.briefing);
      if (data.aiWarning) setAiWarning(data.aiWarning);
      toast.success(`Synced ${data.insertedCount ?? 0} fresh stories!`);
    } catch {
      toast.error("Failed to refresh feeds");
    } finally {
      setRefreshing(false);
    }
  }

  function handleDetectLocation() {
    if (!navigator.geolocation) {
      toast.info("Using default Kakinada, Andhra Pradesh.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}`
          );
          const geo = await res.json();
          const city =
            geo?.address?.city ||
            geo?.address?.town ||
            geo?.address?.county ||
            "Kakinada";
          const state = geo?.address?.state || "Andhra Pradesh";
          const detected = `${city}, ${state}`;
          setLocation(detected);
          await fetch("/api/preferences", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ defaultCity: city, defaultRegion: state }),
          });
          await handleRefreshPulse(detected);
        } catch {
          toast.error("Could not resolve city; keeping Kakinada, AP.");
        }
      },
      () => toast.info("Location denied; keeping Kakinada, AP.")
    );
  }

  const categories = [
    "all",
    "cricket",
    "kabaddi",
    "football",
    "tollywood",
    "politics",
    "local",
    "tech",
  ];

  const availableSources = Array.from(
    new Set(news.map((n) => n.source).filter(Boolean))
  ).slice(0, 10);

  const filteredNews = news.filter((n) => {
    if (selectedCategory !== "all" && n.category !== selectedCategory)
      return false;
    if (selectedSource !== "all" && n.source !== selectedSource) return false;
    return true;
  });

  const leadStory = filteredNews[0] ?? null;
  const remainingStories = filteredNews.slice(1);

  const nowRef = new Date();
  const currentMonthKey = todayKey.slice(0, 7);
  const daysLeftMonth = Math.max(
    1,
    new Date(nowRef.getFullYear(), nowRef.getMonth() + 1, 0).getDate() -
      nowRef.getDate() +
      1
  );
  const todaySpend = initialExpenses
    .filter((e) => e.entryType === "expense" && e.logDate === todayKey)
    .reduce((acc, e) => acc + e.amount, 0);
  const monthSpend = initialExpenses
    .filter(
      (e) => e.entryType === "expense" && e.logDate.startsWith(currentMonthKey)
    )
    .reduce((acc, e) => acc + e.amount, 0);
  const safeDailyBudget = Math.round(
    Math.max(0, monthlyBudget - monthSpend) / daysLeftMonth
  );
  const latestWeightVal = initialHealth.find(
    (h) => Number.isFinite(Number(h.weightKg)) && Number(h.weightKg) > 20
  )?.weightKg;
  const doneHabitsToday = logs.filter(
    (l) => l.logDate === todayKey && l.completed
  ).length;
  const upcomingEvent = initialCountdowns[0] ?? null;

  return (
    <div className="space-y-6">
      {/* Top Editorial Bento Header */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="surface-card relative min-w-0 overflow-hidden rounded-3xl p-4 sm:p-6 lg:col-span-8">
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-[11px] font-semibold text-amber-400">
                  <MapPin className="h-3 w-3" />
                  {location}
                </span>
                <span className="surface-elevated inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] text-[var(--text-secondary)]">
                  <Clock className="h-3 w-3 text-emerald-400" />
                  {timeMood} · Auto-Sync 7 AM &amp; 7 PM IST
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                Daily Pulse for{" "}
                <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
                  {displayName}
                </span>
              </h1>
              <p className="mt-1 text-sm text-[var(--text-secondary)]">
                Live intelligence across Cricket, Kabaddi, Barça, Tollywood,
                Janasena, Tech &amp; Kakinada.
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2">
              <button
                type="button"
                onClick={toggleFocusMode}
                className={cn(
                  "pressable inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold transition",
                  focusOnly
                    ? "border border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                    : "surface-elevated text-[var(--text-primary)] hover:border-amber-400/40"
                )}
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                {focusOnly ? "Focus: ON" : "Focus"}
              </button>
              <button
                type="button"
                onClick={handleDetectLocation}
                className="pressable surface-elevated inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] transition hover:border-amber-400/40"
              >
                <LocateFixed className="h-3.5 w-3.5 text-amber-400" />
                Detect City
              </button>
              <button
                type="button"
                onClick={() => handleRefreshPulse()}
                disabled={refreshing}
                className="pressable inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950 transition hover:bg-amber-300 disabled:opacity-60"
              >
                <RefreshCw
                  className={cn("h-3.5 w-3.5", refreshing && "animate-spin")}
                />
                {refreshing ? "Syncing..." : "Refresh Pulse"}
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border-hairline)] pt-4 text-xs">
            <Link href="/vaults" className="group">
              <span className="text-[var(--text-muted)]">Active Vaults</span>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text-primary)] group-hover:text-amber-400">
                {counts.vaults}
              </p>
            </Link>
            <Link href="/journey" className="group">
              <span className="text-[var(--text-muted)]">Journey Milestones</span>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text-primary)] group-hover:text-amber-400">
                {counts.journey}
              </p>
            </Link>
            <Link href="/studio" className="group">
              <span className="text-[var(--text-muted)]">Studio Notes</span>
              <p className="mt-0.5 text-lg font-extrabold text-[var(--text-primary)] group-hover:text-amber-400">
                {counts.posts}
              </p>
            </Link>
          </div>
        </div>

        {/* Live Kakinada Weather Card */}
        <div className="surface-card flex min-w-0 flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
              Local Weather
            </span>
            <CloudSun className="h-5 w-5 text-amber-400" />
          </div>
          {weather ? (
            <>
              <div className="my-3 flex items-baseline gap-3">
                <span className="text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {weather.temperatureC}°C
                </span>
                <span className="text-sm font-medium text-amber-400">
                  {weather.condition}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--text-secondary)]">
                <div>
                  <p className="text-[var(--text-muted)]">Feels</p>
                  <p className="font-bold text-[var(--text-primary)]">
                    {weather.apparentC}°C
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[var(--text-muted)]">
                    <Droplets className="h-3 w-3" /> Hum
                  </p>
                  <p className="font-bold text-[var(--text-primary)]">
                    {weather.humidity}%
                  </p>
                </div>
                <div>
                  <p className="flex items-center gap-1 text-[var(--text-muted)]">
                    <Wind className="h-3 w-3" /> Wind
                  </p>
                  <p className="font-bold text-[var(--text-primary)]">
                    {weather.windKmh} km/h
                  </p>
                </div>
              </div>
            </>
          ) : (
            <p className="text-xs text-[var(--text-muted)]">
              Weather unavailable offline.
            </p>
          )}
        </div>
      </section>

      {/* 4-Tile Daily Glance Cockpit Strip */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <a
          href="#tracker"
          className="surface-card pressable flex flex-col justify-between rounded-2xl p-3.5 transition hover:border-amber-400/45"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Today Spend · Safe/Day
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-lg font-extrabold text-amber-400">
              ₹{todaySpend.toLocaleString("en-IN")}
            </span>
            <span className="text-[11px] font-semibold text-emerald-400">
              / ₹{safeDailyBudget.toLocaleString("en-IN")}
            </span>
          </div>
        </a>

        <a
          href="#tracker"
          className="surface-card pressable flex flex-col justify-between rounded-2xl p-3.5 transition hover:border-emerald-400/45"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Weight · Goal {targetWeightKg} kg
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-lg font-extrabold text-emerald-400">
              {latestWeightVal ? `${latestWeightVal} kg` : "Log today"}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">
              {initialHealth[0]?.steps ? `${initialHealth[0].steps} steps` : "Fitness"}
            </span>
          </div>
        </a>

        <Link
          href="/quick"
          className="surface-card pressable flex flex-col justify-between rounded-2xl p-3.5 transition hover:border-sky-400/45"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Habits Checked Today
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="text-lg font-extrabold text-sky-400">
              {doneHabitsToday}/{habits.length}
            </span>
            <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
              Quick Log →
            </span>
          </div>
        </Link>

        <Link
          href="/watchlist"
          className="surface-card pressable flex flex-col justify-between rounded-2xl p-3.5 transition hover:border-amber-400/45"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {upcomingEvent ? "Next Event" : "Tracked Interests"}
          </span>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="truncate text-sm font-extrabold text-[var(--text-primary)]">
              {upcomingEvent ? upcomingEvent.title : `${counts.vaults} Vaults`}
            </span>
            <span className="shrink-0 text-[11px] font-semibold text-amber-400">
              {upcomingEvent ? upcomingEvent.targetDate : `${counts.posts} Notes`}
            </span>
          </div>
        </Link>
      </section>

      {/* Quick Watchlist HD Avatar Strip */}
      {!focusOnly && (
      <section className="flex w-full max-w-full gap-3 overflow-x-auto pb-1">
        {vaultStrip.map((v) => {
          const isEmblem = v.imageUrl && v.coverUrl && v.imageUrl !== v.coverUrl;
          return (
            <Link
              key={v.id}
              href={`/vaults/${v.slug}`}
              className="surface-card group flex w-28 shrink-0 flex-col items-center gap-2 rounded-2xl p-2.5 text-center transition hover:border-amber-400/50"
            >
              <div className="h-14 w-14 overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-black/20">
                <img
                  src={v.imageUrl || v.coverUrl}
                  alt={v.name}
                  className={cn(
                    "h-full w-full transition duration-300 group-hover:scale-110",
                    isEmblem ? "object-contain p-1.5" : "object-cover object-top"
                  )}
                />
              </div>
              <span className="line-clamp-1 w-full text-[11px] font-semibold text-[var(--text-primary)]">
                {v.name.replace(" (IPL)", "").replace(" (Cricket)", "")}
              </span>
            </Link>
          );
        })}
      </section>
      )}

      {/* Matchday & Sports Radar */}
      {!focusOnly && (
      <section className="grid gap-3 md:grid-cols-3">
        {[
          {
            category: "cricket",
            label: "Cricket · India & MI",
            href: "/vaults/mumbai-indians-ipl",
            accent: "text-amber-400",
          },
          {
            category: "kabaddi",
            label: "Kabaddi · PKL & India",
            href: "/vaults/team-india-pkl-kabaddi",
            accent: "text-emerald-400",
          },
          {
            category: "football",
            label: "Football · Barça & Messi",
            href: "/vaults/fc-barcelona",
            accent: "text-sky-400",
          },
        ].map((board) => {
          const items = news
            .filter((n) => n.category === board.category)
            .slice(0, 2);
          return (
            <div key={board.category} className="surface-card rounded-2xl p-4">
              <div className="mb-2.5 flex items-center justify-between">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider",
                    board.accent
                  )}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  {board.label}
                </span>
                <Link
                  href={board.href}
                  className="text-[11px] text-[var(--text-muted)] hover:text-amber-400"
                >
                  Vault →
                </Link>
              </div>
              {items.length === 0 ? (
                <p className="text-[11px] text-[var(--text-muted)]">
                  Click Refresh Pulse for latest matchday stories.
                </p>
              ) : (
                <div className="space-y-2">
                  {items.map((it) => (
                    <a
                      key={it.id}
                      href={it.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="surface-elevated block rounded-xl p-2.5 transition hover:border-amber-400/40"
                    >
                      <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-[var(--text-primary)]">
                        {it.title}
                      </p>
                      <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                        {it.source} · {formatRelativeDate(it.publishedAt)}
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </section>
      )}

      {aiWarning && (
        <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{aiWarning}</span>
        </div>
      )}

      {/* Asymmetric 12-Col Body: News & AI Briefing (8) + Habits & Queue (4) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 Cols: AI Briefing + Live News */}
        <div className="min-w-0 space-y-6 lg:col-span-8">
          {/* AI Briefing */}
          <section className="surface-card rounded-3xl p-6">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-bold text-amber-400">
                <Sparkles className="h-3.5 w-3.5" />
                {briefing ? `Briefing · ${briefing.briefingDate}` : "Morning Digest"}
              </span>
              <div className="flex items-center gap-3">
                {briefing && (
                  <button
                    type="button"
                    onClick={toggleAudioBriefing}
                    className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-3 py-1 text-[11px] font-semibold text-emerald-400 transition hover:border-emerald-400/40"
                  >
                    {speaking ? (
                      <>
                        <Square className="h-3 w-3 fill-current" /> Stop Audio
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" /> Listen (1m)
                      </>
                    )}
                  </button>
                )}
                <Link
                  href="/ai"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:underline"
                >
                  Ask AI <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {briefing ? (
              <div className="space-y-4">
                <h2 className="text-xl font-bold text-[var(--text-primary)]">
                  {briefing.headline}
                </h2>
                <MarkdownView content={briefing.summaryMarkdown} />
                <div className="grid gap-3 sm:grid-cols-2">
                  {briefing.teachingPrompt && (
                    <div className="surface-elevated rounded-2xl p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-emerald-400">
                        <BookOpen className="h-3.5 w-3.5" /> What to Teach
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {briefing.teachingPrompt}
                      </p>
                    </div>
                  )}
                  {briefing.improvementNudge && (
                    <div className="surface-elevated rounded-2xl p-3.5">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-amber-400">
                        <Lightbulb className="h-3.5 w-3.5" /> Improvement Nudge
                      </p>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {briefing.improvementNudge}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-secondary)]">
                Click <strong>Refresh Pulse</strong> to synthesize today&apos;s live
                AI morning briefing across your interests.
              </p>
            )}
          </section>

          {/* Category & Trusted Source Filters + Adaptive Layout Switcher */}
          <div className="min-w-0 space-y-2">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 w-full flex-1 gap-2 overflow-x-auto pb-1">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={cn(
                      "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold capitalize transition",
                      selectedCategory === cat
                        ? "border-amber-400 bg-amber-400 text-zinc-950"
                        : "surface-elevated text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {cat === "all"
                      ? `All (${news.length})`
                      : CATEGORY_META[cat]?.label ?? cat}
                  </button>
                ))}
              </div>
              <div className="surface-elevated flex items-center gap-1 rounded-xl p-1">
                {[
                  { id: "magazine", icon: LayoutGrid, label: "Magazine" },
                  { id: "ticker", icon: List, label: "Ticker" },
                  { id: "gallery", icon: GalleryHorizontal, label: "Cards" },
                ].map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() =>
                        switchViewMode(m.id as "magazine" | "ticker" | "gallery")
                      }
                      title={m.label}
                      className={cn(
                        "inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-bold transition",
                        viewMode === m.id
                          ? "bg-amber-400 text-zinc-950"
                          : "text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      )}
                    >
                      <Icon className="h-3 w-3" />
                      <span className="hidden sm:inline">{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {availableSources.length > 1 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Sources:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSource("all")}
                  className={cn(
                    "shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold",
                    selectedSource === "all"
                      ? "bg-emerald-400/20 text-emerald-400"
                      : "surface-elevated text-[var(--text-muted)]"
                  )}
                >
                  All
                </button>
                {availableSources.map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSelectedSource(src)}
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold",
                      selectedSource === src
                        ? "bg-emerald-400/20 text-emerald-400"
                        : "surface-elevated text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    {src}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Daily Adaptive Spotlight */}
          {spotlightVault && (
            <Link
              href={`/vaults/${spotlightVault.slug}`}
              className="surface-card flex items-center justify-between gap-3 rounded-2xl border border-amber-400/20 px-4 py-3 transition hover:border-amber-400/50"
            >
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={spotlightVault.imageUrl || spotlightVault.coverUrl}
                  alt={spotlightVault.name}
                  className="h-10 w-10 shrink-0 rounded-xl object-cover object-top"
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                    Today&apos;s Vault Spotlight
                  </p>
                  <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                    Revisit {spotlightVault.name} — check history &amp; milestones
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-amber-400" />
            </Link>
          )}

          {/* Lead Story */}
          {leadStory && viewMode !== "ticker" && (
            <a
              href={leadStory.url}
              target="_blank"
              rel="noopener noreferrer"
              className="surface-card card-interactive group grid overflow-hidden rounded-3xl sm:grid-cols-12"
            >
              {(() => {
                const leadImg = resolveNewsMedia(leadStory, 0);
                const isLocalPortrait = leadImg.startsWith("/images/");
                return (
                  <div className="relative aspect-video overflow-hidden bg-black/50 sm:col-span-5 sm:aspect-auto sm:min-h-[210px]">
                    <img
                      src={leadImg}
                      alt=""
                      aria-hidden="true"
                      className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                    />
                    <img
                      src={leadImg}
                      alt={leadStory.title}
                      onError={() =>
                        setBrokenUrls((b) => ({ ...b, [leadStory.id]: true }))
                      }
                      className={cn(
                        "relative z-10 h-full w-full",
                        isLocalPortrait
                          ? "object-contain p-2"
                          : "object-cover object-center"
                      )}
                    />
                    <span className="absolute left-3 top-3 z-20 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-bold uppercase text-zinc-950">
                      Lead Story
                    </span>
                  </div>
                );
              })()}
              <div className="flex flex-col justify-between p-5 sm:col-span-7">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
                    {leadStory.source} ·{" "}
                    {(CATEGORY_META[leadStory.category] ?? CATEGORY_META.custom).label}
                  </p>
                  <h3 className="mt-1.5 text-lg font-bold leading-snug text-[var(--text-primary)] group-hover:text-amber-400">
                    {leadStory.title}
                  </h3>
                  {leadStory.summary && (
                    <p className="mt-2 line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {leadStory.summary}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                  <span>{formatRelativeDate(leadStory.publishedAt)}</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                    Read <ExternalLink className="h-3 w-3" />
                  </span>
                </div>
              </div>
            </a>
          )}

          {/* Adaptive News Feed (Magazine / Gallery Cards / Compact Ticker) */}
          {viewMode === "ticker" ? (
            <div className="surface-card divide-y divide-[var(--border-hairline)] overflow-hidden rounded-3xl">
              {filteredNews.slice(0, 18).map((item) => {
                const meta = CATEGORY_META[item.category] ?? CATEGORY_META.custom;
                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between gap-3 px-4 py-3 transition hover:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <span
                        className={cn(
                          "mr-2 inline-block rounded-full border px-2 py-0.5 text-[9px] font-bold",
                          meta.badgeClass
                        )}
                      >
                        {meta.label}
                      </span>
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </span>
                    </div>
                    <span className="shrink-0 text-[10px] text-[var(--text-muted)]">
                      {item.source} · {formatRelativeDate(item.publishedAt)}
                    </span>
                  </a>
                );
              })}
            </div>
          ) : (
            <div
              className={cn(
                "grid gap-4",
                viewMode === "gallery" ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2"
              )}
            >
              {remainingStories.slice(0, focusOnly ? 4 : 12).map((item, idx) => {
                const meta = CATEGORY_META[item.category] ?? CATEGORY_META.custom;
                const bgImg = resolveNewsMedia(item, idx + 1);
                const isLocalPortrait = bgImg.startsWith("/images/");
                const isRead = !!readIds[item.id];

                return (
                  <a
                    key={item.id}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => markNewsRead(item.id)}
                    className={cn(
                      "surface-card card-interactive pressable group flex flex-col overflow-hidden rounded-3xl",
                      isRead && "opacity-75"
                    )}
                  >
                    <div className="relative aspect-video overflow-hidden bg-black/50">
                      <img
                        src={bgImg}
                        alt=""
                        aria-hidden="true"
                        loading="lazy"
                        decoding="async"
                        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-35 blur-xl"
                      />
                      <img
                        src={bgImg}
                        alt={item.title}
                        loading="lazy"
                        decoding="async"
                        onError={() =>
                          setBrokenUrls((b) => ({ ...b, [item.id]: true }))
                        }
                        className={cn(
                          "relative z-10 h-full w-full",
                          isLocalPortrait
                            ? "object-contain p-2"
                            : "object-cover object-center"
                        )}
                      />
                      <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                      <span
                        className={cn(
                          "absolute left-3 top-3 z-20 rounded-full border px-2.5 py-0.5 text-[10px] font-bold backdrop-blur",
                          meta.badgeClass
                        )}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[var(--text-primary)] group-hover:text-amber-400">
                        {item.title}
                      </h3>
                      <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                        <span className="truncate font-medium">{item.source}</span>
                        <span className="inline-flex shrink-0 items-center gap-1">
                          {formatRelativeDate(item.publishedAt)}
                          <ExternalLink className="h-3 w-3" />
                        </span>
                      </div>
                    </div>
                  </a>
                );
              })}
            </div>
          )}
        </div>

        {/* Right 4 Cols: Voice/Weight/Budget + Daily Win + Daily Habits + Watchlist Spotlight */}
        <aside className="min-w-0 space-y-6 lg:col-span-4">
          <DailyTrackerWidget
            initialHealth={initialHealth}
            initialExpenses={initialExpenses}
            targetWeightKg={targetWeightKg}
            monthlyBudget={monthlyBudget}
          />
          {/* 1-Tap Daily Win & Learning Check-In */}
          <section className="surface-card rounded-3xl p-5">
            <h2 className="text-sm font-bold text-[var(--text-primary)]">
              1-Tap Daily Win &amp; Learning
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
              What did you test, automate, ship, or learn today?
            </p>
            <form onSubmit={handleLogDailyWin} className="mt-3 flex gap-2">
              <input
                type="text"
                value={dailyWinText}
                onChange={(e) => setDailyWinText(e.target.value)}
                placeholder="e.g. Built k6 spike test or read AI-QA notes..."
                className="surface-elevated flex-1 rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={savingWin || !dailyWinText.trim()}
                className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-2 text-xs font-bold text-zinc-950 disabled:opacity-50"
              >
                <Send className="h-3 w-3" /> Log
              </button>
            </form>
          </section>

          {/* Daily Rituals / Improvement Tracker */}
          <section className="surface-card rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-400" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Daily Rituals
                </h2>
              </div>
              <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-400">
                {completedTodayCount}/{habits.length} today
              </span>
            </div>

            <div className="mb-4 h-2 overflow-hidden rounded-full bg-black/25">
              <div
                className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-300"
                style={{
                  width: `${habits.length ? Math.round((completedTodayCount / habits.length) * 100) : 0}%`,
                }}
              />
            </div>

            <div className="space-y-2">
              {habits.map((h) => {
                const done = isCompletedToday(h.id);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleToggleHabit(h)}
                    className={cn(
                      "surface-elevated flex w-full items-start gap-2.5 rounded-2xl p-3 text-left transition",
                      done && "border-emerald-500/35 opacity-80"
                    )}
                  >
                    {done ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
                    )}
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "text-xs font-semibold",
                          done
                            ? "line-through text-[var(--text-muted)]"
                            : "text-[var(--text-primary)]"
                        )}
                      >
                        {h.title}
                      </p>
                      {h.targetNote && (
                        <p className="text-[10px] text-[var(--text-muted)]">
                          {h.targetNote}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {addingHabit ? (
              <form onSubmit={handleAddHabit} className="mt-3 flex gap-2">
                <input
                  type="text"
                  autoFocus
                  value={newHabitTitle}
                  onChange={(e) => setNewHabitTitle(e.target.value)}
                  placeholder="New daily ritual..."
                  className="surface-elevated flex-1 rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950"
                >
                  Add
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingHabit(true)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:underline"
              >
                <Plus className="h-3.5 w-3.5" /> Add Daily Ritual
              </button>
            )}
          </section>

          {/* Watchlist Queue Spotlight (hidden in Simple Mode) */}
          <div className="simple-hide space-y-6">
            <ActivityHeatmap activeDates={activeDates} />

            <CountdownWidget initialEvents={initialCountdowns} />

            <section className="surface-card rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookmarkCheck className="h-4 w-4 text-sky-400" />
                <h2 className="text-sm font-bold text-[var(--text-primary)]">
                  Movies &amp; Match Queue
                </h2>
              </div>
              <Link
                href="/watchlist"
                className="text-[11px] font-semibold text-amber-400 hover:underline"
              >
                Open Queue →
              </Link>
            </div>

            <div className="space-y-2.5">
              {initialWatchlist.map((w) => (
                <Link
                  key={w.id}
                  href="/watchlist"
                  className="surface-elevated flex items-center justify-between gap-2 rounded-2xl p-3 transition hover:border-amber-400/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                      {w.title}
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {w.domain} · {w.releaseOrDate}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-400">
                    {w.status}
                  </span>
                </Link>
              ))}
            </div>
          </section>
          </div>
        </aside>
      </div>
    </div>
  );
}
