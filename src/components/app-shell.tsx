"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Newspaper,
  Compass,
  BookmarkCheck,
  Briefcase,
  Cpu,
  Network,
  Route,
  NotebookPen,
  BrainCircuit,
  Settings,
  LogOut,
  Search,
  Plus,
  SunMedium,
  Moon,
  Flame,
  Download,
  Mic,
  LayoutGrid,
  X,
  Minimize2,
  Maximize2,
  Zap,
  Globe,
  CheckSquare,
} from "lucide-react";
import { toast } from "sonner";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { CommandPalette } from "@/components/command-palette";
import { QuickCaptureModal } from "@/components/quick-capture-modal";
import { FocusTimer } from "@/components/focus-timer";
import { BrandLogo } from "@/components/brand-logo";
import type { WeatherSnapshot } from "@/lib/weather";

const NAV_ITEMS = [
  { href: "/today", label: "Today", icon: CheckSquare },
  { href: "/pulse", label: "Pulse", icon: Newspaper },
  { href: "/vaults", label: "Vaults", icon: Compass },
  { href: "/tech", label: "Tech", icon: Cpu },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/watchlist", label: "Queue", icon: BookmarkCheck },
  { href: "/journey", label: "Journey", icon: Route },
  { href: "/studio", label: "Studio", icon: NotebookPen },
  { href: "/graph", label: "Graph", icon: Network },
  { href: "/ai", label: "AI Lab", icon: BrainCircuit },
];

const PRIMARY_DESKTOP_HREFS = ["/today", "/pulse", "/vaults", "/jobs", "/studio"];

const SIDE_HUBS = [
  { href: "/ai", label: "AI Lab", icon: BrainCircuit, desc: "Chat with Second Brain & live RAG" },
  { href: "/tech", label: "Tech Radar", icon: Cpu, desc: "AI, Playwright & engineering news" },
  { href: "/watchlist", label: "Watchlist Queue", icon: BookmarkCheck, desc: "Movies, matches & books" },
  { href: "/journey", label: "Portfolio & Journey", icon: Route, desc: "GitHub, LinkedIn, apps & timeline" },
  { href: "/graph", label: "Knowledge Graph", icon: Network, desc: "Connected vaults & notes map" },
  { href: "/quick", label: "Quick Mini Popup", icon: Zap, desc: "Instant ₹ spend & daily note card" },
  { href: "/portfolio", label: "Public Portfolio", icon: Globe, desc: "Shareable developer showcase" },
];

const THEMES = ["obsidian", "nothing", "saffron", "daylight"] as const;
type ThemeMode = (typeof THEMES)[number];
const ACCENTS = [
  { id: "amber", label: "Amber", swatch: "bg-amber-400" },
  { id: "emerald", label: "Emerald", swatch: "bg-emerald-400" },
  { id: "sky", label: "Sky", swatch: "bg-sky-400" },
  { id: "rose", label: "Rose", swatch: "bg-rose-400" },
] as const;
type AccentMode = (typeof ACCENTS)[number]["id"];

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function AppShell({
  children,
  userName,
  locationLabel = "Kakinada, AP",
  initialTheme = "obsidian",
  weather = null,
}: {
  children: React.ReactNode;
  userName: string;
  locationLabel?: string;
  initialTheme?: string;
  weather?: WeatherSnapshot | null;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useState<ThemeMode>(
    THEMES.includes(initialTheme as ThemeMode)
      ? (initialTheme as ThemeMode)
      : "obsidian"
  );
  const [cmdOpen, setCmdOpen] = useState(false);
  const [captureOpen, setCaptureOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSideOpen, setDesktopSideOpen] = useState(false);
  const [simpleMode, setSimpleMode] = useState(false);
  const [accent, setAccent] = useState<AccentMode>("amber");
  const [autoAdapt, setAutoAdapt] = useState(false);
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const [installEvent, setInstallEvent] =
    useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    function onBeforeInstall(e: Event) {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    }
    window.addEventListener("beforeinstallprompt", onBeforeInstall);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }

    const timerId = window.setTimeout(() => {
      const autoOn = window.localStorage.getItem("universe-auto-theme") === "1";
      setAutoAdapt(autoOn);
      if (autoOn) {
        const hour = new Date().getHours();
        const picked: ThemeMode =
          hour >= 7 && hour < 17 ? "daylight" : hour < 21 ? "nothing" : "obsidian";
        setTheme(picked);
        document.documentElement.setAttribute("data-theme", picked);
      }
      const savedAccent = window.localStorage.getItem("universe-accent") as AccentMode | null;
      if (savedAccent && ACCENTS.some((a) => a.id === savedAccent)) {
        setAccent(savedAccent);
        document.documentElement.setAttribute("data-accent", savedAccent);
      }
      const savedDensity = window.localStorage.getItem("universe-simple-ui");
      if (savedDensity === "1") {
        setSimpleMode(true);
        document.documentElement.setAttribute("data-density", "simple");
      }
      const params = new URLSearchParams(window.location.search);
      const cap = params.get("capture");
      if (cap === "voice" || cap === "quick") {
        setCaptureOpen(true);
      }
    }, 0);

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.clearTimeout(timerId);
    };
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    const clearId = window.setTimeout(() => setNavigatingTo(null), 0);
    return () => window.clearTimeout(clearId);
  }, [pathname]);

  function toggleSimpleMode() {
    setSimpleMode((prev) => {
      const next = !prev;
      document.documentElement.setAttribute(
        "data-density",
        next ? "simple" : "full"
      );
      window.localStorage.setItem("universe-simple-ui", next ? "1" : "0");
      toast.success(
        next ? "Simple Mode ON — minimal cards & fast scan" : "Full View restored"
      );
      return next;
    });
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function selectAccent(next: AccentMode) {
    setAccent(next);
    document.documentElement.setAttribute("data-accent", next);
    window.localStorage.setItem("universe-accent", next);
    toast.success(`Accent glow set to ${next}`);
  }

  function toggleAutoTheme() {
    setAutoAdapt((prev) => {
      const next = !prev;
      window.localStorage.setItem("universe-auto-theme", next ? "1" : "0");
      if (next) {
        const hour = new Date().getHours();
        const picked: ThemeMode =
          hour >= 7 && hour < 17 ? "daylight" : hour < 21 ? "nothing" : "obsidian";
        setTheme(picked);
        document.documentElement.setAttribute("data-theme", picked);
      }
      toast.success(next ? "Auto Time Theme ON (Daylight → Nothing → Obsidian)" : "Manual theme locked");
      return next;
    });
  }

  async function cycleTheme() {
    const idx = THEMES.indexOf(theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    toast.success(`Theme switched to ${next}`);
    await fetch("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ themeMode: next }),
    }).catch(() => {});
  }

  async function handleSignOut() {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  const ThemeIcon =
    theme === "daylight"
      ? SunMedium
      : theme === "saffron"
        ? Flame
        : theme === "nothing"
          ? Cpu
          : Moon;

  return (
    <div className="dot-canvas min-h-[100dvh] overflow-x-clip pb-28 md:pb-12">
      {navigatingTo && navigatingTo !== pathname && (
        <div className="fixed inset-x-0 top-0 z-50 h-0.5 overflow-hidden bg-amber-500/20">
          <div className="animate-route-bar h-full w-1/2 bg-amber-400" />
        </div>
      )}
      {/* Floating Top OS Dock */}
      <div className="sticky top-0 z-40 px-3 pt-2.5 sm:px-6 sm:pt-3">
        <header className="surface-dock mx-auto flex max-w-7xl items-center justify-between gap-2 rounded-2xl px-3 py-2 sm:gap-3 sm:px-3.5 sm:py-2.5">
          {/* Brand + Live Location/Temp Subtitle */}
          <div className="flex shrink-0 items-center gap-2">
            <Link href="/pulse" className="flex items-center gap-2">
              <BrandLogo size={34} className="shrink-0 shadow-md shadow-amber-500/15" />
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold tracking-tight text-[var(--text-primary)]">
                  {userName}&apos;s Universe
                </p>
                <p className="truncate text-[10px] text-[var(--text-muted)]">
                  {weather ? `${weather.temperatureC}°C · ` : ""}
                  {locationLabel}
                </p>
              </div>
            </Link>
          </div>

          {/* Center Navigation Pills (Clean 5 Core Tabs on Desktop) */}
          <nav className="hidden items-center justify-center gap-1 rounded-xl p-0.5 md:flex">
            {NAV_ITEMS.filter((it) =>
              PRIMARY_DESKTOP_HREFS.includes(it.href)
            ).map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={true}
                  onClick={() => {
                    if (pathname !== item.href) setNavigatingTo(item.href);
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition lg:px-3.5",
                    active
                      ? "bg-amber-400 text-zinc-950 shadow-sm"
                      : "text-[var(--text-secondary)] hover:bg-white/5 hover:text-[var(--text-primary)]"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right Utilities (Minimal & Uncluttered) */}
          <div className="flex shrink-0 items-center gap-1.5">
            {installEvent && (
              <button
                type="button"
                onClick={async () => {
                  await installEvent.prompt();
                  const choice = await installEvent.userChoice;
                  if (choice.outcome === "accepted") {
                    setInstallEvent(null);
                    toast.success("Personal Universe installed!");
                  }
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-1.5 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/25"
                title="Install Personal Universe as App"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Install</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="surface-elevated inline-flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs text-[var(--text-secondary)] transition hover:border-amber-400/40 hover:text-[var(--text-primary)]"
              title="Search Everything (Cmd+K)"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Search</span>
              <kbd className="hidden rounded bg-black/20 px-1.5 py-0.5 text-[10px] font-mono lg:inline">
                ⌘K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setCaptureOpen(true)}
              className="pressable inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
              title="Quick Capture Note"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Capture</span>
            </button>

            <button
              type="button"
              onClick={() => setDesktopSideOpen(true)}
              title="Side Menu: More Hubs, Timer, Theme & Settings"
              className={cn(
                "surface-elevated hidden items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition md:inline-flex",
                desktopSideOpen
                  ? "border-amber-400 text-amber-400"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5 text-amber-400" />
              <span className="hidden lg:inline">Menu</span>
            </button>
          </div>
        </header>
      </div>

      {/* Full-Width Spatial Workspace */}
      <main className="animate-fade-up mx-auto w-full min-w-0 max-w-7xl overflow-x-clip px-3.5 pt-4 sm:px-6 sm:pt-6">
        {children}
      </main>

      {/* Mobile Floating One-Thumb Voice Capture FAB */}
      <button
        type="button"
        onClick={() => setCaptureOpen(true)}
        aria-label="Speak or Capture Anything"
        className="fixed bottom-20 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-zinc-950 shadow-2xl shadow-amber-500/35 transition active:scale-95 md:hidden"
      >
        <Mic className="h-5 w-5" />
      </button>

      {/* Mobile 5-Slot Bottom Dock + More Apps Drawer */}
      <nav className="surface-dock safe-bottom fixed inset-x-2 bottom-2 z-40 grid grid-cols-5 gap-1 rounded-2xl p-1.5 shadow-2xl md:hidden">
        {NAV_ITEMS.filter((it) =>
          ["/today", "/pulse", "/vaults", "/jobs"].includes(it.href)
        ).map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={true}
              onClick={() => {
                setMobileMenuOpen(false);
                if (pathname !== item.href) setNavigatingTo(item.href);
              }}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition",
                active
                  ? "bg-amber-400 text-zinc-950 shadow-sm"
                  : "text-[var(--text-secondary)]"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((v) => !v)}
          className={cn(
            "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold transition",
            mobileMenuOpen
              ? "bg-amber-400 text-zinc-950 shadow-sm"
              : "text-[var(--text-secondary)]"
          )}
        >
          <LayoutGrid className="h-4 w-4" />
          <span>More</span>
        </button>
      </nav>

      {/* Mobile More Apps & Controls Sheet */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/75 backdrop-blur-sm md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="surface-card safe-bottom w-full rounded-t-3xl p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                All Universe Apps &amp; Controls
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-[var(--text-muted)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              {NAV_ITEMS.filter((it) =>
                ["/studio", "/ai", "/tech", "/watchlist", "/journey", "/graph"].includes(
                  it.href
                )
              ).map((item) => {
                const Icon = item.icon;
                const active =
                  pathname === item.href ||
                  pathname.startsWith(`${item.href}/`);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      if (pathname !== item.href) setNavigatingTo(item.href);
                    }}
                    className={cn(
                      "surface-elevated flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-semibold transition",
                      active
                        ? "border-amber-400 text-amber-400"
                        : "text-[var(--text-primary)]"
                    )}
                  >
                    <Icon className="h-4 w-4 text-amber-400" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="surface-elevated flex flex-col items-center gap-1.5 rounded-2xl p-3 text-xs font-semibold text-[var(--text-primary)]"
              >
                <Settings className="h-4 w-4 text-sky-400" />
                <span>Settings</span>
              </Link>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  Accent
                </span>
                {ACCENTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`${item.label} accent`}
                    onClick={() => selectAccent(item.id)}
                    className={cn(
                      "pressable h-5 w-5 rounded-full transition",
                      item.swatch,
                      accent === item.id ? "ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-card)]" : "opacity-60"
                    )}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={toggleAutoTheme}
                className={cn(
                  "pressable rounded-xl border px-2.5 py-1 text-[10px] font-semibold",
                  autoAdapt
                    ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                    : "border-[var(--border-hairline)] text-[var(--text-muted)]"
                )}
              >
                {autoAdapt ? "Auto Day/Night: ON" : "Auto Day/Night"}
              </button>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={toggleSimpleMode}
                className={cn(
                  "surface-elevated flex items-center justify-center gap-1.5 rounded-2xl py-3 text-[11px] font-semibold",
                  simpleMode ? "border-amber-400 text-amber-400" : "text-[var(--text-primary)]"
                )}
              >
                {simpleMode ? (
                  <Minimize2 className="h-3.5 w-3.5 text-amber-400" />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5 text-sky-400" />
                )}
                {simpleMode ? "Simple" : "Full UI"}
              </button>
              <button
                type="button"
                onClick={cycleTheme}
                className="surface-elevated flex items-center justify-center gap-1.5 rounded-2xl py-3 text-[11px] font-semibold text-[var(--text-primary)]"
              >
                <ThemeIcon className="h-3.5 w-3.5 text-amber-400" />
                {theme}
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="surface-elevated flex items-center justify-center gap-1.5 rounded-2xl py-3 text-[11px] font-semibold text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Slide-Over Side Menu */}
      {desktopSideOpen && (
        <div
          className="fixed inset-0 z-50 hidden justify-end bg-black/60 backdrop-blur-sm md:flex"
          onClick={() => setDesktopSideOpen(false)}
        >
          <aside
            className="surface-card flex h-full w-80 flex-col justify-between overflow-y-auto border-l border-[var(--border-hairline)] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
                  More Hubs &amp; Controls
                </span>
                <button
                  type="button"
                  onClick={() => setDesktopSideOpen(false)}
                  className="surface-elevated rounded-xl p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="surface-elevated flex items-center justify-between rounded-2xl p-3">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Focus Timer
                </span>
                <FocusTimer />
              </div>

              <div className="space-y-1.5">
                {SIDE_HUBS.map((hub) => {
                  const Icon = hub.icon;
                  const active =
                    pathname === hub.href || pathname.startsWith(`${hub.href}/`);
                  return (
                    <Link
                      key={hub.href}
                      href={hub.href}
                      prefetch={true}
                      onClick={() => {
                        setDesktopSideOpen(false);
                        if (pathname !== hub.href) setNavigatingTo(hub.href);
                      }}
                      className={cn(
                        "surface-elevated flex items-start gap-3 rounded-2xl p-3 transition hover:border-amber-400/50",
                        active && "border-amber-400 bg-amber-400/10"
                      )}
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--text-primary)]">
                          {hub.label}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)]">
                          {hub.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-[var(--border-hairline)] pt-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Accent
                  </span>
                  {ACCENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-label={`${item.label} accent`}
                      onClick={() => selectAccent(item.id)}
                      className={cn(
                        "pressable h-4 w-4 rounded-full transition",
                        item.swatch,
                        accent === item.id ? "ring-2 ring-white ring-offset-2 ring-offset-[var(--bg-card)]" : "opacity-60"
                      )}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={toggleAutoTheme}
                  className={cn(
                    "pressable rounded-lg border px-2 py-1 text-[10px] font-semibold",
                    autoAdapt
                      ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-300"
                      : "border-[var(--border-hairline)] text-[var(--text-muted)]"
                  )}
                >
                  {autoAdapt ? "Auto Theme" : "Manual"}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={toggleSimpleMode}
                  className={cn(
                    "surface-elevated flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold",
                    simpleMode ? "border-amber-400 text-amber-400" : "text-[var(--text-primary)]"
                  )}
                >
                  {simpleMode ? (
                    <Minimize2 className="h-3.5 w-3.5 text-amber-400" />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5 text-sky-400" />
                  )}
                  {simpleMode ? "Simple UI" : "Full UI"}
                </button>
                <button
                  type="button"
                  onClick={cycleTheme}
                  className="surface-elevated flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold capitalize text-[var(--text-primary)]"
                >
                  <ThemeIcon className="h-3.5 w-3.5 text-amber-400" />
                  {theme}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/settings"
                  onClick={() => setDesktopSideOpen(false)}
                  className="surface-elevated flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-sky-400"
                >
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="surface-elevated flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold text-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Command Palette & Quick Capture */}
      <CommandPalette
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        onQuickCapture={() => setCaptureOpen(true)}
      />
      <QuickCaptureModal
        open={captureOpen}
        onClose={() => setCaptureOpen(false)}
      />
    </div>
  );
}
