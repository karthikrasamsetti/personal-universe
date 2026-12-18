import { cacheLife, cacheTag } from "next/cache";
import type { PortfolioProfile } from "@/db/schema";
import { CACHE_TAGS } from "@/lib/cache-tags";

export const DEFAULT_PORTFOLIO_PROFILE: PortfolioProfile = {
  headline:
    "SDET, Performance & AI Quality Engineer · 4 Yrs · Playwright, k6, Appium & LangGraph",
  bio: "Building intelligent testing systems at the seam of QA & AI — scalable UI, API, mobile & performance automation alongside LangGraph agents, Graph RAG pipelines (KūzuDB), PerfAgent, and shipped full-stack AI apps like BudgetFlow, MediClear, and Personal Universe OS.",
  location: "Hyderabad / Kakinada, Andhra Pradesh, India",
  githubUsername: "karthikrasamsetti",
  linkedinUrl: "https://www.linkedin.com/in/karthik-rasamsetti",
  resumeUrl: "https://karthikrasamsetti.github.io/Karthik_Rasamsetti_Resume.pdf",
  email: "karthikrasamsetti@gmail.com",
  isPublicPortfolio: true,
  skills: [
    "Playwright",
    "k6 Performance",
    "Appium & BrowserStack",
    "Selenium & WebdriverIO",
    "LangGraph Multi-Agent",
    "Graph RAG (KūzuDB)",
    "Python / Java / TypeScript",
    "Next.js / React / FastAPI",
    "PostgreSQL + pgvector",
    "LLM Evals (DeepEval / RAGAS)",
    "Azure DevOps & CircleCI",
    "Grafana & Prometheus",
  ],
  apps: [
    {
      id: "app-personal-universe",
      name: "Personal Universe OS",
      description:
        "AI-powered personal command center & mobile PWA combining Interests Vaults, RSS/OG sync, pgvector RAG, QA Jobs radar, Habit Heatmap, Weight & ₹ Budget voice tracker, and Web Push.",
      url: "https://personal-universe.vercel.app",
      githubUrl: "https://github.com/karthikrasamsetti",
      platform: "Next.js 16 PWA · Neon Postgres",
      stack: ["Next.js 16", "pgvector", "AI SDK", "Web Push", "Drizzle"],
      status: "Live",
    },
    {
      id: "app-perfagent",
      name: "PerfAgent",
      description:
        "AI-driven performance testing agent that drafts load test plans from requirements, generates executable k6 scripts, runs load tests, and produces diagnostic threshold reports.",
      url: "https://karthikrasamsetti.github.io/#projects",
      githubUrl: "https://github.com/karthikrasamsetti/perfagent",
      platform: "AI Performance Agent",
      stack: ["Python", "LangGraph", "k6", "FastAPI", "Gemini", "React"],
      status: "Featured",
    },
    {
      id: "app-budgetflow",
      name: "BudgetFlow",
      description:
        "Full-stack personal budget planner with an AI tool-calling assistant — natural-language expense logging, SQL-backed spending Q&A, token/latency observability, and category budget alerts.",
      url: "https://budgetflow-nine-zeta.vercel.app",
      githubUrl: "https://github.com/karthikrasamsetti/budgetflow",
      platform: "Full-Stack AI Web App",
      stack: ["React", "FastAPI", "PostgreSQL", "Groq", "Gemini", "Vercel"],
      status: "Live App",
    },
    {
      id: "app-mediclear",
      name: "MediClear",
      description:
        "Bilingual health companion explaining prescriptions and lab reports in plain English, Telugu & Hindi with voice read-aloud, medication reminders, and lab-value trend charts.",
      url: "https://mediclear-mu.vercel.app",
      githubUrl: "https://github.com/karthikrasamsetti/mediclear",
      platform: "Bilingual AI Health App",
      stack: ["React", "FastAPI", "PostgreSQL", "Gemini", "Claude", "OpenAI"],
      status: "Live App",
    },
    {
      id: "app-qa-engine",
      name: "QA Engine (11-Agent Platform)",
      description:
        "11-agent LangGraph platform turning plain-English user stories into validated, executed Playwright browser tests inside Docker sandboxes with self-healing selectors & streaming triage.",
      url: "",
      githubUrl: "https://github.com/karthikrasamsetti/qa-engine",
      platform: "AI Quality Automation",
      stack: ["Python", "LangGraph", "Playwright", "Docker", "ChromaDB"],
      status: "Featured",
    },
    {
      id: "app-diagnostician",
      name: "CI/CD Failure Diagnostician",
      description:
        "Read-only AI agent triaging CI test failures into application bug, broken test, flaky test, or environment issue with confidence scoring and reasoning over logs & diffs.",
      url: "",
      githubUrl: "https://github.com/karthikrasamsetti/diagnostician",
      platform: "AI Triage Agent",
      stack: ["Python", "LangGraph", "Anthropic", "OpenAI", "FastAPI", "pytest"],
      status: "Open Source",
    },
    {
      id: "app-playwright-utaf",
      name: "Playwright UTAF",
      description:
        "Universal Test Automation Framework built on Page Object Model with parallel sharding, Allure & Grafana dashboards, Docker, GitHub Actions, Azure Pipelines, and Jenkins.",
      url: "",
      githubUrl: "https://github.com/karthikrasamsetti/playwright_UTAF",
      platform: "E2E Framework",
      stack: ["JavaScript", "Playwright", "Docker", "Grafana", "Azure DevOps"],
      status: "2 Stars",
    },
    {
      id: "app-ai-sql",
      name: "AI SQL Assistant",
      description:
        "Schema-aware natural language to read-only SQLite assistant powered by Qwen2.5-Coder-7B with strict SELECT safety gates and unit-tested execution.",
      url: "",
      githubUrl: "https://github.com/karthikrasamsetti/ai-sql-assistant",
      platform: "AI Tooling",
      stack: ["Python", "Hugging Face", "Gradio", "SQLite", "pytest"],
      status: "Open Source",
    },
  ],
  experience: [
    {
      id: "exp-qualibrix",
      role: "SDET · AI Quality Engineering",
      company: "Feuji · QualiBrix (AI Test Automation Platform)",
      period: "2026 — Present",
      highlights: [
        "Developing a Performance Agent for Feuji's QualiBrix platform using Python, LangGraph, and k6 (automated load-test planning, script generation, execution & diagnostics).",
        "Contributed to a Graph RAG service (KūzuDB, FastAPI, PostgreSQL) enriching Jira story context with verified knowledge graphs for grounded AI test generation.",
        "Investigated and resolved multi-tenant architecture issues across platform services.",
      ],
    },
    {
      id: "exp-ontrac",
      role: "Performance & QA Automation Engineer",
      company: "Feuji · OnTrac (Logistics & Transportation)",
      period: "2024 — Present",
      highlights: [
        "Planned and executed k6 load tests validating peak-traffic stability at ~2.5× normal load, migrating legacy WebLOAD scripts to k6 + Grafana.",
        "Built Pytest E2E UI & DB checks across 4 services plus mobile coverage with Appium & BrowserStack.",
        "Integrated Azure DevOps PR-gated automation pipelines, cutting manual regression effort by ~60%.",
      ],
    },
    {
      id: "exp-leaselock",
      role: "QA Automation Engineer",
      company: "Feuji · LeaseLock (FinTech / Insurance)",
      period: "2023 — 2024",
      highlights: [
        "Built modular Playwright and Selenium components in the Unified Test Automation Framework (UTAF) across UI, API, and database layers.",
        "Wired nightly CircleCI automation pipelines, increasing automation coverage by ~50% while reducing flaky failures.",
      ],
    },
    {
      id: "exp-encore",
      role: "QA Automation Engineer",
      company: "Feuji · Encore (Event Management)",
      period: "2023",
      highlights: [
        "Maintained Cucumber BDD & Selenium cross-browser suites across Chrome, Firefox, Safari, and Edge in Agile shift-left sprints.",
      ],
    },
  ],
  achievements: [
    "4 Years hands-on in QA Automation, Performance Engineering & AI Quality",
    "~60% manual regression reduction via PR-gated CI automation pipelines",
    "~2.5× peak traffic load validated with k6 & Grafana observability",
    "~50% automation coverage lift across Playwright, Selenium & Appium",
  ],
};

export function mergePortfolioProfile(
  raw?: Partial<PortfolioProfile> | null
): PortfolioProfile {
  if (!raw) return DEFAULT_PORTFOLIO_PROFILE;
  const hasPlaceholderLinkedin =
    !raw.linkedinUrl || raw.linkedinUrl.endsWith("/karthikrasamsetti");
  const isOldDefaultApps =
    Array.isArray(raw.apps) &&
    raw.apps.length <= 2 &&
    raw.apps.some((a) => a.id === "app-qa-perf-kit");

  return {
    headline: raw.headline ?? DEFAULT_PORTFOLIO_PROFILE.headline,
    bio: raw.bio ?? DEFAULT_PORTFOLIO_PROFILE.bio,
    location: raw.location ?? DEFAULT_PORTFOLIO_PROFILE.location,
    githubUsername:
      raw.githubUsername ?? DEFAULT_PORTFOLIO_PROFILE.githubUsername,
    linkedinUrl: hasPlaceholderLinkedin
      ? DEFAULT_PORTFOLIO_PROFILE.linkedinUrl
      : raw.linkedinUrl!,
    resumeUrl: raw.resumeUrl || DEFAULT_PORTFOLIO_PROFILE.resumeUrl,
    email: raw.email || DEFAULT_PORTFOLIO_PROFILE.email,
    isPublicPortfolio:
      typeof raw.isPublicPortfolio === "boolean"
        ? raw.isPublicPortfolio
        : DEFAULT_PORTFOLIO_PROFILE.isPublicPortfolio,
    skills:
      Array.isArray(raw.skills) && raw.skills.length > 0
        ? raw.skills
        : DEFAULT_PORTFOLIO_PROFILE.skills,
    apps:
      !Array.isArray(raw.apps) || isOldDefaultApps
        ? DEFAULT_PORTFOLIO_PROFILE.apps
        : raw.apps,
    experience:
      Array.isArray(raw.experience) &&
      raw.experience.length > 0 &&
      raw.experience[0]?.id !== "exp-qa-perf"
        ? raw.experience
        : DEFAULT_PORTFOLIO_PROFILE.experience,
    achievements:
      Array.isArray(raw.achievements) && raw.achievements.length > 0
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
