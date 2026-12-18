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
  CloudSun,
  Download,
  Mic,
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

const THEMES = ["obsidian", "daylight", "saffron"] as const;
type ThemeMode = (typeof THEMES)[number];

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
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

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
    theme === "daylight" ? SunMedium : theme === "saffron" ? Flame : Moon;

  return (
    <div className="dot-canvas min-h-screen pb-24 md:pb-12">
      {/* Floating Top OS Dock */}
      <div className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <header className="surface-dock mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 shadow-xl">
          {/* Brand + Live Weather */}
          <div className="flex items-center gap-3">
            <Link href="/pulse" className="flex items-center gap-2.5">
              <BrandLogo size={36} className="shadow-md shadow-amber-500/15" />
              <div className="hidden sm:block">
                <p className="text-xs font-extrabold tracking-tight text-[var(--text-primary)]">
                  {userName}&apos;s Universe
                </p>
                <p className="text-[10px] text-[var(--text-muted)]">
                  {locationLabel}
                </p>
              </div>
            </Link>

            {weather && (
              <div className="surface-elevated hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] lg:flex">
                <CloudSun className="h-3.5 w-3.5 text-amber-400" />
                <span className="font-bold text-[var(--text-primary)]">
                  {weather.temperatureC}°C
                </span>
                <span>{weather.condition}</span>
              </div>
            )}
          </div>

          {/* Center Navigation Pills */}
          <nav className="hidden items-center gap-1 rounded-xl p-0.5 md:flex">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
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

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5">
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
            <FocusTimer />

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
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950 transition hover:bg-amber-300"
              title="Quick Capture Note"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Capture</span>
            </button>

            <button
              type="button"
              onClick={cycleTheme}
              title={`Theme: ${theme} (click to switch)`}
              className="surface-elevated rounded-xl p-2 text-[var(--text-secondary)] transition hover:text-amber-400"
            >
              <ThemeIcon className="h-3.5 w-3.5" />
            </button>

            <Link
              href="/settings"
              title="Settings"
              className={cn(
                "surface-elevated rounded-xl p-2 transition",
                pathname === "/settings"
                  ? "text-amber-400"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              )}
            >
              <Settings className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={handleSignOut}
              title="Sign Out"
              className="surface-elevated rounded-xl p-2 text-[var(--text-secondary)] transition hover:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>
      </div>

      {/* Full-Width Spatial Workspace */}
      <main className="animate-fade-up mx-auto w-full max-w-7xl px-4 pt-6 sm:px-6">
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

      {/* Mobile Bottom Tab Bar */}
      <nav className="surface-dock safe-bottom fixed inset-x-2 bottom-2 z-40 flex snap-x snap-mandatory gap-1 overflow-x-auto rounded-2xl p-1.5 shadow-2xl md:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-w-[60px] shrink-0 snap-start flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 text-[10px] font-semibold transition",
                active
                  ? "bg-amber-400 text-zinc-950 shadow-sm"
                  : "text-[var(--text-secondary)]"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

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
