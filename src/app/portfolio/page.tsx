import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Briefcase,
  FileText,
  FolderGit2,
  Globe,
  Layers,
  Mail,
  MapPin,
  Sparkles,
  Star,
} from "lucide-react";
import { getCachedPortfolioShowcase } from "@/lib/cached-data";
import { BrandLogo } from "@/components/brand-logo";
import {
  PortfolioFilterGrid,
  PortfolioLiveRunner,
} from "@/components/portfolio-live-runner";

const SKILL_MATRIX = [
  { name: "Playwright / Selenium / Appium", pct: 92 },
  { name: "k6 / WebLOAD & Grafana", pct: 90 },
  { name: "LangGraph & Multi-Agent QA", pct: 84 },
  { name: "Graph RAG & Vector Search", pct: 82 },
  { name: "Python / Java / TypeScript", pct: 88 },
  { name: "Next.js / FastAPI / Postgres", pct: 85 },
];

async function PortfolioPublicContent() {
  const { displayName, portfolio, github, entries } =
    await getCachedPortfolioShowcase();

  if (!portfolio.isPublicPortfolio) {
    return (
      <div className="dot-canvas flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] px-4">
        <div className="surface-card max-w-md space-y-3 rounded-3xl p-6 text-center">
          <h1 className="text-lg font-extrabold text-[var(--text-primary)]">
            Portfolio is Currently Private
          </h1>
          <p className="text-xs text-[var(--text-secondary)]">
            The owner has temporarily switched their public portfolio off.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Universe
          </Link>
        </div>
      </div>
    );
  }

  const avatarSrc =
    github?.avatarUrl || "https://karthikrasamsetti.github.io/me.png";

  return (
    <div className="dot-canvas min-h-[100dvh] bg-[var(--bg-canvas)] px-4 py-6 sm:px-6 sm:py-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Top Bar */}
        <header className="surface-dock flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size={32} />
            <span className="text-xs font-extrabold tracking-tight text-[var(--text-primary)]">
              {displayName} Rasamsetti · Engineering Portfolio
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://karthikrasamsetti.github.io"
              target="_blank"
              rel="noopener noreferrer"
              className="surface-elevated inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-amber-400"
            >
              <Globe className="h-3 w-3" /> GitHub Site
            </a>
            {portfolio.githubUsername && (
              <a
                href={`https://github.com/${portfolio.githubUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-elevated inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)]"
              >
                <FolderGit2 className="h-3 w-3 text-amber-400" /> GitHub
              </a>
            )}
            {portfolio.linkedinUrl && (
              <a
                href={portfolio.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-elevated inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-sky-400"
              >
                <Briefcase className="h-3 w-3" /> LinkedIn
              </a>
            )}
            <Link
              href="/journey"
              className="rounded-full bg-amber-400 px-3.5 py-1.5 text-[11px] font-bold text-zinc-950"
            >
              Owner OS
            </Link>
          </div>
        </header>

        {/* Split Editorial Hero: Identity Left + Interactive Test/Agent Runner Right */}
        <section className="grid items-center gap-6 lg:grid-cols-12">
          <div className="surface-card space-y-5 rounded-3xl p-6 lg:col-span-7 sm:p-8">
            <div className="flex items-start gap-4">
              <img
                src={avatarSrc}
                alt={displayName}
                className="h-16 w-16 shrink-0 rounded-2xl border border-amber-400/35 object-cover sm:h-20 sm:w-20"
              />
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-400">
                    <Sparkles className="h-3 w-3" /> Available · SDET / AI-QA / Perf
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                    <MapPin className="h-3 w-3 text-amber-400" />
                    {portfolio.location}
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  Karthik{" "}
                  <span className="font-editorial text-[1.12em] font-normal italic text-amber-400">
                    Rasamsetti
                  </span>
                </h1>
                <p className="text-xs font-semibold text-sky-400 sm:text-sm">
                  {portfolio.headline}
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              {portfolio.bio}
            </p>

            {/* Impact KPI Strip */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { val: "4+ Yrs", sub: "QA, Perf & AI" },
                { val: "~60%", sub: "Regression Cut" },
                { val: "~2.5×", sub: "Peak Load Validated" },
                { val: "~50%", sub: "Coverage Lift" },
              ].map((stat) => (
                <div
                  key={stat.sub}
                  className="surface-elevated rounded-2xl p-3 text-center"
                >
                  <p className="text-base font-extrabold text-amber-400">
                    {stat.val}
                  </p>
                  <p className="text-[10px] text-[var(--text-muted)]">
                    {stat.sub}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {portfolio.resumeUrl && (
                <a
                  href={portfolio.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-zinc-950"
                >
                  <FileText className="h-3.5 w-3.5" /> Resume PDF
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              {portfolio.linkedinUrl && (
                <a
                  href={portfolio.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-sky-400"
                >
                  <Briefcase className="h-3.5 w-3.5" /> LinkedIn
                </a>
              )}
              {portfolio.email && (
                <a
                  href={`mailto:${portfolio.email}`}
                  className="surface-elevated inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-[var(--text-primary)]"
                >
                  <Mail className="h-3.5 w-3.5 text-emerald-400" /> Email
                </a>
              )}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <PortfolioLiveRunner />
          </div>
        </section>

        {/* Filterable Apps, AI Systems & QA Builds */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-400" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Shipped AI Products, Agents &amp; Automation Frameworks
            </h2>
          </div>
          <PortfolioFilterGrid apps={portfolio.apps} />
        </section>

        {/* Skills Proficiency Matrix + Career Experience */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="surface-card space-y-4 rounded-3xl p-6 lg:col-span-5">
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              Core Engineering Stack
            </h2>
            <div className="space-y-3">
              {SKILL_MATRIX.map((sk) => (
                <div key={sk.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {sk.name}
                    </span>
                    <span className="font-mono text-[11px] text-amber-400">
                      {sk.pct}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-black/30">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-sky-400"
                      style={{ width: `${sk.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-2">
              {portfolio.skills.map((skill) => (
                <span
                  key={skill}
                  className="surface-elevated rounded-full px-2.5 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>

          <div className="surface-card space-y-4 rounded-3xl p-6 lg:col-span-7">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Experience Track Record
              </h2>
            </div>
            <div className="space-y-3">
              {portfolio.experience.map((exp) => (
                <div
                  key={exp.id}
                  className="surface-elevated space-y-2 rounded-2xl p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      {exp.role}
                    </p>
                    <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-amber-400">
                      {exp.period}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-sky-400">
                    {exp.company}
                  </p>
                  <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                    {exp.highlights.map((h, idx) => (
                      <li key={idx}>{h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Live GitHub Repositories + Recent Journey Milestones */}
        {github && github.repos.length > 0 && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <FolderGit2 className="h-4 w-4 text-sky-400" />
                <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
                  Live GitHub Repositories (@{github.username})
                </h2>
              </div>
              <span className="text-xs text-[var(--text-muted)]">
                {github.publicRepos} Public Repos · {github.followers} Followers
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {github.repos.map((repo) => (
                <a
                  key={repo.id}
                  href={repo.htmlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="surface-card card-interactive flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                        {repo.name}
                      </p>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-amber-400">
                        <Star className="h-3 w-3" /> {repo.stars}
                      </span>
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--text-secondary)]">
                      {repo.description || "Engineering & automation project."}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                    <span>{repo.language}</span>
                    <span className="inline-flex items-center gap-0.5 text-sky-400">
                      Open <ArrowUpRight className="h-3 w-3" />
                    </span>
                  </div>
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="surface-card space-y-4 rounded-3xl p-6">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-400" />
            <h2 className="text-base font-extrabold text-[var(--text-primary)]">
              Recent Engineering &amp; Personal Journey
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {entries.slice(0, 4).map((entry) => (
              <div key={entry.id} className="surface-elevated rounded-2xl p-4">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase text-amber-400">
                  <span>{entry.dateLabel}</span>
                  <span>{entry.category}</span>
                </div>
                <p className="mt-1 text-xs font-bold text-[var(--text-primary)]">
                  {entry.title}
                </p>
                <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                  {entry.summary}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default function PublicPortfolioPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--bg-canvas)] text-sm text-[var(--text-secondary)]">
          Loading portfolio...
        </div>
      }
    >
      <PortfolioPublicContent />
    </Suspense>
  );
}
