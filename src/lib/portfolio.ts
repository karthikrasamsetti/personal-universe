import { cacheLife, cacheTag } from "next/cache";
import type { PortfolioProfile } from "@/db/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";

export const DEFAULT_PORTFOLIO_PROFILE: PortfolioProfile = {
  headline: "QA Automation & Performance Engineer · 4+ Yrs · AI in QA & App Builder",
  bio: "Building reliable end-to-end test automation frameworks, high-concurrency load suites, AI-powered quality agents, and full-stack personal web/mobile applications from Kakinada, Andhra Pradesh.",
  location: "Kakinada, Andhra Pradesh, India",
  githubUsername: "karthikrasamsetti",
  linkedinUrl: "https://www.linkedin.com/in/karthikrasamsetti",
  resumeUrl: "",
  email: "",
  isPublicPortfolio: true,
  skills: [
    "Playwright",
    "Selenium",
    "Cypress",
    "k6",
    "Apache JMeter",
    "AI in QA / LLM Evals",
    "TypeScript",
    "Next.js",
    "Postgres + pgvector",
    "CI/CD & Vercel",
    "API & Contract Testing",
    "App Development",
  ],
  apps: [
    {
      id: "app-personal-universe",
      name: "Personal Universe OS",
      description:
        "AI-powered daily command center combining Sports/Cinema Vaults, Kakinada radar, pgvector RAG, QA Jobs radar, and Nothing Phone (2a) PWA voice tracking.",
      url: "https://personal-universe.vercel.app",
      githubUrl: "https://github.com/karthikrasamsetti",
      platform: "Next.js PWA · Web & Android",
      stack: ["Next.js 16", "Neon Postgres", "pgvector", "AI SDK", "Web Push"],
      status: "Live Production",
    },
    {
      id: "app-qa-perf-kit",
      name: "QA & k6 Performance Suite Blueprint",
      description:
        "Reusable Playwright E2E + k6 API stress testing patterns, automated threshold gates, and LLM grounding evaluation templates.",
      url: "",
      githubUrl: "https://github.com/karthikrasamsetti",
      platform: "Playwright · k6 · JMeter",
      stack: ["Playwright", "k6", "TypeScript", "GitHub Actions"],
      status: "Active Toolkit",
    },
  ],
  experience: [
    {
      id: "exp-qa-perf",
      role: "QA Automation & Performance Engineer",
      company: "Software Quality & Reliability Engineering",
      period: "4+ Years Experience",
      highlights: [
        "Designed resilient Playwright/Selenium E2E suites and API contract verification pipelines across CI/CD.",
        "Architected k6 and JMeter load, spike, and soak benchmarks to pinpoint P95/P99 latency bottlenecks.",
        "Integrating AI Agents, RAG evaluation harnesses, and automated root-cause triage into modern QA workflows.",
      ],
    },
  ],
  achievements: [
    "4+ Years hands-on in QA Automation & Performance Engineering",
    "Shipping full-stack Next.js, AI Agents, RAG & Android PWA applications",
    "Continuous learner & mentor sharing simplified software engineering lessons",
  ],
};

export function mergePortfolioProfile(
  raw?: Partial<PortfolioProfile> | null
): PortfolioProfile {
  if (!raw) return DEFAULT_PORTFOLIO_PROFILE;
  return {
    headline: raw.headline ?? DEFAULT_PORTFOLIO_PROFILE.headline,
    bio: raw.bio ?? DEFAULT_PORTFOLIO_PROFILE.bio,
    location: raw.location ?? DEFAULT_PORTFOLIO_PROFILE.location,
    githubUsername: raw.githubUsername ?? DEFAULT_PORTFOLIO_PROFILE.githubUsername,
    linkedinUrl: raw.linkedinUrl ?? DEFAULT_PORTFOLIO_PROFILE.linkedinUrl,
    resumeUrl: raw.resumeUrl ?? DEFAULT_PORTFOLIO_PROFILE.resumeUrl,
    email: raw.email ?? DEFAULT_PORTFOLIO_PROFILE.email,
    isPublicPortfolio:
      typeof raw.isPublicPortfolio === "boolean"
        ? raw.isPublicPortfolio
        : DEFAULT_PORTFOLIO_PROFILE.isPublicPortfolio,
    skills:
      Array.isArray(raw.skills) && raw.skills.length > 0
        ? raw.skills
        : DEFAULT_PORTFOLIO_PROFILE.skills,
    apps: Array.isArray(raw.apps) ? raw.apps : DEFAULT_PORTFOLIO_PROFILE.apps,
    experience:
      Array.isArray(raw.experience) && raw.experience.length > 0
        ? raw.experience
        : DEFAULT_PORTFOLIO_PROFILE.experience,
    achievements: Array.isArray(raw.achievements)
      ? raw.achievements
      : DEFAULT_PORTFOLIO_PROFILE.achievements,
  };
}

export type GithubRepoItem = {
  id: number;
  name: string;
  description: string;
  htmlUrl: string;
  homepage: string;
  language: string;
  stars: number;
  updatedAt: string;
};

export type GithubShowcaseData = {
  username: string;
  name: string;
  bio: string;
  avatarUrl: string;
  followers: number;
  publicRepos: number;
  htmlUrl: string;
  repos: GithubRepoItem[];
};

export async function fetchGithubShowcase(
  username: string
): Promise<GithubShowcaseData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.journey);

  const clean = username.trim().replace(/^@/, "");
  if (!clean) return null;

  try {
    const headers = {
      Accept: "application/vnd.github+json",
      "User-Agent": "PersonalUniverseApp/1.0",
    };

    const [profileRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(clean)}`, {
        headers,
        signal: AbortSignal.timeout(4000),
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(clean)}/repos?sort=updated&per_page=8`,
        {
          headers,
          signal: AbortSignal.timeout(4000),
        }
      ),
    ]);

    if (!profileRes.ok) return null;
    const userJson = (await profileRes.json()) as Record<string, unknown>;
    const reposRaw = reposRes.ok ? await reposRes.json() : [];

    const repos: GithubRepoItem[] = Array.isArray(reposRaw)
      ? reposRaw
          .filter((r) => !r.fork)
          .slice(0, 6)
          .map((r: Record<string, unknown>) => ({
            id: Number(r.id ?? 0),
            name: String(r.name ?? ""),
            description: String(r.description ?? ""),
            htmlUrl: String(r.html_url ?? ""),
            homepage: String(r.homepage ?? ""),
            language: String(r.language ?? "TypeScript"),
            stars: Number(r.stargazers_count ?? 0),
            updatedAt: String(r.updated_at ?? ""),
          }))
      : [];

    return {
      username: String(userJson.login ?? clean),
      name: String(userJson.name ?? clean),
      bio: String(userJson.bio ?? ""),
      avatarUrl: String(userJson.avatar_url ?? ""),
      followers: Number(userJson.followers ?? 0),
      publicRepos: Number(userJson.public_repos ?? repos.length),
      htmlUrl: String(userJson.html_url ?? `https://github.com/${clean}`),
      repos,
    };
  } catch {
    return null;
  }
}
