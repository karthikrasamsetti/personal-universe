import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Briefcase,
  Code2,
  FolderGit2,
  Globe,
  Layers,
  MapPin,
  Sparkles,
  Star,
} from "lucide-react";
import { getCachedPortfolioShowcase } from "@/lib/cached-data";
import { BrandLogo } from "@/components/brand-logo";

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

  return (
    <div className="dot-canvas min-h-[100dvh] bg-[var(--bg-canvas)] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandLogo size={34} />
            <span className="text-xs font-extrabold tracking-tight text-[var(--text-primary)]">
              {displayName} · Engineering Portfolio
            </span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {portfolio.githubUsername && (
              <a
                href={`https://github.com/${portfolio.githubUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-elevated inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-amber-400/50"
              >
                <FolderGit2 className="h-3.5 w-3.5 text-amber-400" />
                GitHub
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
            {portfolio.linkedinUrl && (
              <a
                href={portfolio.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="surface-elevated inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-400 hover:border-sky-400/50"
              >
                <Briefcase className="h-3.5 w-3.5" />
                LinkedIn
                <ArrowUpRight className="h-3 w-3" />
              </a>
            )}
            <Link
              href="/journey"
              className="rounded-full bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-zinc-950"
            >
              Owner Hub
            </Link>
          </div>
        </header>

        {/* Hero Identity Card */}
        <section className="surface-card rounded-3xl p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            {github?.avatarUrl ? (
              <img
                src={github.avatarUrl}
                alt={displayName}
                className="h-20 w-20 shrink-0 rounded-2xl border border-amber-400/30 object-cover"
              />
            ) : (
              <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-2xl font-extrabold text-amber-400">
                {displayName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-0.5 text-[11px] font-bold text-emerald-400">
                  <Sparkles className="h-3 w-3" /> Open to QA / Perf / AI Engineering
                </span>
                <span className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)]">
                  <MapPin className="h-3 w-3 text-amber-400" />
                  {portfolio.location}
                </span>
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                {displayName}
              </h1>
              <p className="text-sm font-semibold text-amber-400">
                {portfolio.headline}
              </p>
              <p className="max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                {portfolio.bio}
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-1.5">
            {portfolio.skills.map((skill) => (
              <span
                key={skill}
                className="surface-elevated rounded-full px-3 py-1 text-xs font-medium text-[var(--text-primary)]"
              >
                {skill}
              </span>
            ))}
          </div>
        </section>

        {/* Apps & Product Development */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-amber-400" />
            <h2 className="text-lg font-extrabold text-[var(--text-primary)]">
              Apps &amp; Software Built
            </h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {portfolio.apps.map((app) => (
              <div
                key={app.id}
                className="surface-card flex flex-col justify-between rounded-3xl p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-bold text-amber-400">
                      {app.status}
                    </span>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {app.platform}
                    </span>
                  </div>
                  <h3 className="mt-2.5 text-base font-bold text-[var(--text-primary)]">
                    {app.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {app.description}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {app.stack.map((st) => (
                      <span
                        key={st}
                        className="surface-elevated rounded-full px-2 py-0.5 text-[10px] text-[var(--text-muted)]"
                      >
                        {st}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {app.url && (
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-zinc-950"
                    >
                      <Globe className="h-3 w-3" /> Live App
                    </a>
                  )}
                  {app.githubUrl && (
                    <a
                      href={app.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="surface-elevated inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
                    >
                      <Code2 className="h-3 w-3" /> Source
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Live Synced GitHub Repositories */}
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

        {/* Experience & Milestones */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="surface-card space-y-4 rounded-3xl p-6">
            <div className="flex items-center gap-2">
              <Briefcase className="h-4 w-4 text-emerald-400" />
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Experience
              </h2>
            </div>
            {portfolio.experience.map((exp) => (
              <div key={exp.id} className="surface-elevated space-y-2 rounded-2xl p-4">
                <p className="text-sm font-bold text-[var(--text-primary)]">
                  {exp.role}
                </p>
                <p className="text-xs font-semibold text-amber-400">
                  {exp.company} · {exp.period}
                </p>
                <ul className="list-disc space-y-1 pl-4 text-xs text-[var(--text-secondary)]">
                  {exp.highlights.map((h, idx) => (
                    <li key={idx}>{h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="surface-card space-y-4 rounded-3xl p-6">
            <div className="flex items-center gap-2">
              <Award className="h-4 w-4 text-amber-400" />
              <h2 className="text-base font-extrabold text-[var(--text-primary)]">
                Key Journey Highlights
              </h2>
            </div>
            <div className="space-y-2.5">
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
