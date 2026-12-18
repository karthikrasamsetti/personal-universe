import Link from "next/link";
import { Suspense } from "react";
import {
  ArrowRight,
  BrainCircuit,
  Compass,
  Flame,
  Lock,
  Newspaper,
  BookOpen,
  MapPin,
  ShieldCheck,
  Images,
  BookmarkCheck,
  CheckCircle2,
} from "lucide-react";
import { getSessionOrNull } from "@/lib/session";
import { BrandLogo } from "@/components/brand-logo";

async function NavAuthAction() {
  const session = await getSessionOrNull();
  if (session) {
    return (
      <Link
        href="/pulse"
        className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2 text-xs font-bold text-zinc-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-300"
      >
        Open OS <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    );
  }
  return (
    <Link
      href="/sign-in"
      className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2 text-xs font-semibold text-white backdrop-blur transition hover:border-amber-400/50"
    >
      <Lock className="h-3.5 w-3.5 text-amber-400" />
      Owner Sign In
    </Link>
  );
}

async function HeroCtaButton() {
  const session = await getSessionOrNull();
  return (
    <Link
      href={session ? "/pulse" : "/sign-in"}
      className="inline-flex items-center gap-2.5 rounded-full bg-amber-400 px-7 py-3.5 text-sm font-bold text-zinc-950 shadow-xl shadow-amber-500/25 transition hover:scale-[1.02] hover:bg-amber-300"
    >
      {session ? "Enter Personal Universe" : "Claim / Unlock My Universe"}
      <ArrowRight className="h-4 w-4" />
    </Link>
  );
}

const HD_SHOWCASE_WALL = [
  {
    src: "/images/vaults/sachin-tendulkar.jpg",
    title: "Sachin Tendulkar",
    tag: "Cricket Legend",
  },
  {
    src: "/images/vaults/rohit-sharma.jpg",
    title: "Rohit Sharma",
    tag: "Hitman Era",
  },
  {
    src: "/images/gallery/india-cricket-team/photo-1.jpg",
    title: "Team India · Eden Gardens",
    tag: "Men in Blue",
  },
  {
    src: "/images/gallery/mumbai-indians-ipl/photo-1.jpg",
    title: "Mumbai Indians · Wankhede",
    tag: "5x IPL Champs",
  },
  {
    src: "/images/gallery/lionel-messi/photo-1.jpg",
    title: "Lionel Messi",
    tag: "8x Ballon d'Or",
  },
  {
    src: "/images/gallery/fc-barcelona/photo-5.jpg",
    title: "FC Barcelona",
    tag: "Més que un club",
  },
  {
    src: "/images/vaults/pawan-kalyan.jpg",
    title: "Pawan Kalyan",
    tag: "Power Star · Tollywood",
  },
  {
    src: "/images/vaults/kakinada-andhra.jpg",
    title: "Kakinada & Coringa",
    tag: "Local Radar · AP",
  },
];

export default function LandingPage() {
  return (
    <div className="dot-canvas min-h-screen bg-[#09090b] text-zinc-100">
      {/* Floating Top Bar */}
      <div className="sticky top-0 z-40 px-4 pt-3">
        <header className="surface-dock mx-auto flex max-w-6xl items-center justify-between rounded-2xl px-4 py-3 shadow-xl">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size={34} />
            <span className="text-sm font-extrabold tracking-tight text-white">
              Personal Universe
            </span>
          </Link>

          <div className="flex items-center gap-4">
            <a
              href="#gallery-wall"
              className="hidden text-xs font-medium text-zinc-400 hover:text-white sm:inline"
            >
              HD Vaults
            </a>
            <a
              href="#features"
              className="hidden text-xs font-medium text-zinc-400 hover:text-white sm:inline"
            >
              OS Features
            </a>
            <Suspense
              fallback={
                <span className="h-8 w-28 animate-pulse rounded-full bg-white/10" />
              }
            >
              <NavAuthAction />
            </Suspense>
          </div>
        </header>
      </div>

      {/* Editorial Magazine Hero */}
      <section className="mx-auto max-w-6xl px-5 pb-14 pt-14 md:pt-20">
        <div className="mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/25 bg-amber-500/10 px-4 py-1 text-xs font-semibold text-amber-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Private Single-Owner AI Operating System · Kakinada &amp; World
          </div>

          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-6xl lg:leading-[1.05]">
            A daily{" "}
            <span className="font-editorial text-[1.15em] font-normal italic text-amber-300">
              living archive
            </span>{" "}
            for everything you love, learn &amp; build.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-zinc-400 sm:text-lg">
            Uniting real HD photo galleries and chronological{" "}
            <span className="font-semibold text-white">history &amp; Nivriti</span>{" "}
            for Cricket, Kabaddi, Football, Tollywood, and Janasena—with live{" "}
            <span className="font-semibold text-amber-300">Kakinada weather &amp; news</span>
            , daily improvement habits, movie/match queues, and a{" "}
            <span className="font-semibold text-emerald-300">pgvector RAG</span>{" "}
            co-pilot.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Suspense
              fallback={
                <span className="h-12 w-52 animate-pulse rounded-full bg-white/10" />
              }
            >
              <HeroCtaButton />
            </Suspense>
            <a
              href="#gallery-wall"
              className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/70 px-6 py-3.5 text-sm font-semibold text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-900"
            >
              <Images className="h-4 w-4 text-amber-400" />
              Preview Real HD Galleries
            </a>
          </div>
        </div>

        {/* Real HD Gallery Mosaic Strip */}
        <div
          id="gallery-wall"
          className="mt-14 grid grid-cols-2 gap-3 sm:grid-cols-4"
        >
          {HD_SHOWCASE_WALL.map((item, idx) => (
            <div
              key={item.title}
              className={`card-interactive group relative overflow-hidden rounded-3xl border border-zinc-800/90 bg-zinc-900 ${
                idx === 0 || idx === 4 ? "sm:col-span-2 aspect-[16/10]" : "aspect-[4/3]"
              }`}
            >
              <img
                src={item.src}
                alt={item.title}
                className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end justify-between gap-2">
                <div>
                  <span className="inline-block rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 backdrop-blur">
                    {item.tag}
                  </span>
                  <p className="mt-1 text-sm font-bold text-white">
                    {item.title}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* OS Features Bento */}
      <section
        id="features"
        className="border-t border-zinc-800/80 bg-[#0c0d11] py-16"
      >
        <div className="mx-auto max-w-6xl px-5">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-amber-400">
                Daily Driver Architecture
              </p>
              <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                Built to Use Every Morning &amp; Night
              </h2>
            </div>
            <p className="max-w-md text-sm text-zinc-400">
              Switch between Obsidian Ink, Warm Daylight, and Saffron Cobalt
              themes anytime once inside.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Newspaper,
                title: "Daily Pulse & Weather",
                desc: "Live Kakinada weather, RSS feeds across all 11 vaults, and an AI morning digest.",
              },
              {
                icon: Images,
                title: "HD Photo Galleries",
                desc: "5 real HD photos per vault with full-screen lightbox + live web HD photo search.",
              },
              {
                icon: CheckCircle2,
                title: "Daily Habits & Growth",
                desc: "Check off daily learning, teaching, and fitness rituals to build streaks.",
              },
              {
                icon: BookmarkCheck,
                title: "Movies & Match Queue",
                desc: "Track Tollywood films (OG, HHVM), IPL/Barça fixtures, and tech books with ratings.",
              },
              {
                icon: Compass,
                title: "Order & Nivriti Vaults",
                desc: "Chronological eras, records, and legacy notes—customizable via UI or AI chat.",
              },
              {
                icon: Flame,
                title: "Past & Latest Journey",
                desc: "Chronicle everything you've accomplished with photo uploads on Vercel Blob.",
              },
              {
                icon: BookOpen,
                title: "Teaching Studio",
                desc: "Turn raw software learnings into structured lesson outlines in one click.",
              },
              {
                icon: BrainCircuit,
                title: "⌘K Search & RAG Lab",
                desc: "Instant global search plus Neon pgvector RAG & ToolLoopAgent workflows.",
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="surface-card rounded-3xl p-5"
                >
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/10 text-amber-400">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-sm font-bold text-white">{f.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-800/80 py-8 text-xs text-zinc-500">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-5 sm:flex-row">
          <div className="flex flex-wrap items-center gap-4">
            <span>Personal Universe · Next.js 16 · Neon pgvector · Better Auth</span>
            <Link
              href="/portfolio"
              className="font-semibold text-amber-400 hover:underline"
            >
              Public Portfolio →
            </Link>
          </div>
          <span className="inline-flex items-center gap-1 text-amber-300/80">
            <MapPin className="h-3 w-3" /> Default Radar: Kakinada, Andhra Pradesh
          </span>
        </div>
      </footer>
    </div>
  );
}
