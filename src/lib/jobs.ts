import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { jobListings } from "@/db/schema";
import { fetchGoogleNewsRss } from "@/lib/rss";

type NormalizedJob = {
  title: string;
  company: string;
  location: string;
  jobType: string;
  category: "qa" | "performance" | "ai" | "software" | "india" | "remote";
  salary: string;
  url: string;
  source: string;
  tags: string[];
  publishedAt: Date;
};

function classifyJobCategory(
  title: string,
  tags: string[],
  fallback: "qa" | "performance" | "ai" | "software" | "india" | "remote"
): "qa" | "performance" | "ai" | "software" | "india" | "remote" {
  const text = `${title} ${tags.join(" ")}`.toLowerCase();
  if (/(performance|jmeter|k6|gatling|loadrunner|load test|scalability)/.test(text)) {
    return "performance";
  }
  if (/(qa|sdet|quality|automation test|playwright|selenium|cypress|test engineer|testing)/.test(text)) {
    return "qa";
  }
  if (/\b(ai|ml|llm|agent|machine learning|eval)\b/.test(text)) {
    return "ai";
  }
  return fallback;
}

async function fetchRemotiveJobs(): Promise<NormalizedJob[]> {
  try {
    const [qaRes, devRes] = await Promise.all([
      fetch("https://remotive.com/api/remote-jobs?category=qa&limit=25", {
        headers: { "User-Agent": "PersonalUniverseApp/1.0" },
        next: { revalidate: 1800 },
      }),
      fetch("https://remotive.com/api/remote-jobs?category=software-dev&limit=25", {
        headers: { "User-Agent": "PersonalUniverseApp/1.0" },
        next: { revalidate: 1800 },
      }),
    ]);

    const qaData = qaRes.ok ? await qaRes.json() : {};
    const devData = devRes.ok ? await devRes.json() : {};
    const qaJobs = Array.isArray(qaData?.jobs) ? qaData.jobs : [];
    const devJobs = Array.isArray(devData?.jobs) ? devData.jobs : [];

    const mapJob = (j: Record<string, unknown>, forceQa = false): NormalizedJob => {
      const title = String(j.title ?? "QA Automation Engineer");
      const tags = Array.isArray(j.tags)
        ? j.tags.slice(0, 4).map((t) => String(t))
        : forceQa
          ? ["QA Automation", "Remote"]
          : ["Software", "Remote"];
      return {
        title,
        company: String(j.company_name ?? "Remote Co"),
        location: String(j.candidate_required_location ?? "Worldwide Remote"),
        jobType: String(j.job_type ?? "Full-time"),
        category: forceQa
          ? classifyJobCategory(title, tags, "qa")
          : classifyJobCategory(title, tags, "remote"),
        salary: String(j.salary ?? ""),
        url: String(j.url ?? ""),
        source: "Remotive",
        tags,
        publishedAt: j.publication_date
          ? new Date(String(j.publication_date))
          : new Date(),
      };
    };

    return [
      ...qaJobs.slice(0, 15).map((j: Record<string, unknown>) => mapJob(j, true)),
      ...devJobs.slice(0, 10).map((j: Record<string, unknown>) => mapJob(j, false)),
    ];
  } catch {
    return [];
  }
}

async function fetchArbeitnowJobs(): Promise<NormalizedJob[]> {
  try {
    const res = await fetch("https://www.arbeitnow.com/api/job-board-api", {
      headers: { "User-Agent": "PersonalUniverseApp/1.0" },
      next: { revalidate: 1800 },
    });
    if (!res.ok) return [];
    const data = await res.json();
    const jobs = Array.isArray(data?.data) ? data.data : [];
    const filtered = jobs.filter((j: Record<string, unknown>) =>
      /(qa|sdet|automation|playwright|selenium|cypress|performance|jmeter|k6|quality|software|developer|react|next|typescript|ai|engineer)/i.test(
        `${j.title ?? ""} ${(Array.isArray(j.tags) ? j.tags.join(" ") : "")}`
      )
    );
    return filtered.slice(0, 14).map((j: Record<string, unknown>) => {
      const title = String(j.title ?? "Engineer");
      const tags = Array.isArray(j.tags)
        ? j.tags.slice(0, 4).map((t) => String(t))
        : ["Engineering"];
      return {
        title,
        company: String(j.company_name ?? "Tech Co"),
        location: j.remote ? "Remote / Hybrid" : String(j.location ?? "Global"),
        jobType: j.remote ? "Remote" : "Full-time",
        category: classifyJobCategory(title, tags, "software"),
        salary: "",
        url: String(j.url ?? ""),
        source: "Arbeitnow",
        tags,
        publishedAt: j.created_at
          ? new Date(Number(j.created_at) * 1000)
          : new Date(),
      };
    });
  } catch {
    return [];
  }
}

async function fetchJobicyQaJobs(): Promise<NormalizedJob[]> {
  try {
    const [qaRes, testRes] = await Promise.all([
      fetch("https://jobicy.com/api/v2/remote-jobs?count=20&tag=qa", {
        headers: { "User-Agent": "PersonalUniverseApp/1.0" },
        next: { revalidate: 1800 },
      }),
      fetch("https://jobicy.com/api/v2/remote-jobs?count=20&tag=testing", {
        headers: { "User-Agent": "PersonalUniverseApp/1.0" },
        next: { revalidate: 1800 },
      }),
    ]);

    const qaData = qaRes.ok ? await qaRes.json() : {};
    const testData = testRes.ok ? await testRes.json() : {};
    const raw = [
      ...(Array.isArray(qaData?.jobs) ? qaData.jobs : []),
      ...(Array.isArray(testData?.jobs) ? testData.jobs : []),
    ];

    const relevant = raw.filter((j: Record<string, unknown>) =>
      /(qa|quality|test|automation|sdet|performance|k6|jmeter|playwright|selenium|cypress|ai|data quality|reliability)/i.test(
        `${j.jobTitle ?? ""} ${j.jobExcerpt ?? ""}`
      )
    );

    const seen = new Set<string>();
    const normalized: NormalizedJob[] = [];
    for (const j of relevant) {
      const url = String(j.url ?? "");
      if (!url || seen.has(url)) continue;
      seen.add(url);
      const title = String(j.jobTitle ?? "QA Automation Engineer");
      const tags = [
        "QA Automation",
        ...(Array.isArray(j.jobIndustry)
          ? j.jobIndustry.slice(0, 2).map((t: unknown) => String(t))
          : []),
        "Remote",
      ];
      normalized.push({
        title,
        company: String(j.companyName ?? "Remote Tech"),
        location: String(j.jobGeo ?? "Worldwide Remote"),
        jobType: Array.isArray(j.jobType)
          ? j.jobType.map((t: unknown) => String(t)).join(", ")
          : String(j.jobType ?? "Full-time"),
        category: classifyJobCategory(title, tags, "qa"),
        salary:
          j.annualSalaryMin && j.annualSalaryMax
            ? `${j.salaryCurrency ?? "USD"} ${j.annualSalaryMin}–${j.annualSalaryMax}`
            : "",
        url,
        source: "Jobicy QA",
        tags,
        publishedAt: j.pubDate ? new Date(String(j.pubDate)) : new Date(),
      });
    }
    return normalized.slice(0, 18);
  } catch {
    return [];
  }
}

async function fetchQaPerformanceHiringFeed(): Promise<NormalizedJob[]> {
  const [qaItems, perfItems, indiaItems] = await Promise.all([
    fetchGoogleNewsRss("QA automation SDET Playwright engineer hiring", 8),
    fetchGoogleNewsRss("performance testing k6 JMeter OR AI testing QA engineer", 8),
    fetchGoogleNewsRss(
      "QA Automation SDET hiring India Hyderabad Bengaluru remote",
      6
    ),
  ]);

  return [
    ...qaItems.map((it) => ({
      title: it.title,
      company: it.source,
      location: "India / Remote",
      jobType: "QA & SDET Hiring",
      category: "qa" as const,
      salary: "",
      url: it.url,
      source: "QA & SDET Radar",
      tags: ["QA Automation", "SDET", "4+ Yrs"],
      publishedAt: it.publishedAt,
    })),
    ...perfItems.map((it) => ({
      title: it.title,
      company: it.source,
      location: "India / Global",
      jobType: "Performance & AI QA",
      category: "performance" as const,
      salary: "",
      url: it.url,
      source: "Perf & AI-QA Radar",
      tags: ["Performance Engineering", "k6 / JMeter", "AI in QA"],
      publishedAt: it.publishedAt,
    })),
    ...indiaItems.map((it) => ({
      title: it.title,
      company: it.source,
      location: "India / Hyderabad / Bengaluru",
      jobType: "India QA Hiring",
      category: "india" as const,
      salary: "",
      url: it.url,
      source: "India QA Radar",
      tags: ["India", "QA Automation", "SDET"],
      publishedAt: it.publishedAt,
    })),
  ];
}

const CURATED_QA_SEARCH_BOARDS: NormalizedJob[] = [
  {
    title: "QA Automation & SDET Roles (4+ Yrs · Playwright / Selenium)",
    company: "LinkedIn India & Remote",
    location: "Hyderabad / Bengaluru / Remote",
    jobType: "Saved Job Search",
    category: "qa",
    salary: "₹16L–₹32L / Remote",
    url: "https://www.linkedin.com/jobs/search/?keywords=QA%20Automation%20Engineer%20Playwright%20Selenium&location=India",
    source: "Curated QA Radar",
    tags: ["QA Automation", "Playwright", "Selenium", "4+ Yrs"],
    publishedAt: new Date(),
  },
  {
    title: "Performance Engineer Roles (JMeter / k6 / Load Testing)",
    company: "LinkedIn India & Remote",
    location: "Hyderabad / Bengaluru / Remote",
    jobType: "Saved Job Search",
    category: "performance",
    salary: "₹18L–₹35L / Remote",
    url: "https://www.linkedin.com/jobs/search/?keywords=Performance%20Test%20Engineer%20k6%20JMeter&location=India",
    source: "Curated Perf Radar",
    tags: ["Performance Engineering", "k6", "JMeter", "4+ Yrs"],
    publishedAt: new Date(),
  },
  {
    title: "AI in QA / LLM Evaluation & Agentic Test Engineer Roles",
    company: "Wellfound & Global Startups",
    location: "Remote / India",
    jobType: "Saved Job Search",
    category: "ai",
    salary: "Global / Equity + Comp",
    url: "https://www.linkedin.com/jobs/search/?keywords=AI%20QA%20Engineer%20OR%20LLM%20Evaluation%20Engineer",
    source: "Curated AI-QA Radar",
    tags: ["AI in QA", "LLM Testing", "Agentic QA", "Automation"],
    publishedAt: new Date(),
  },
];

export async function refreshLatestJobs() {
  const db = getDb();
  const [jobicyQa, remotive, arbeitnow, qaAndIndiaFeed] = await Promise.all([
    fetchJobicyQaJobs(),
    fetchRemotiveJobs(),
    fetchArbeitnowJobs(),
    fetchQaPerformanceHiringFeed(),
  ]);

  const combined = [
    ...CURATED_QA_SEARCH_BOARDS,
    ...jobicyQa,
    ...qaAndIndiaFeed,
    ...remotive,
    ...arbeitnow,
  ].filter((j) => Boolean(j.url));

  let insertedCount = 0;
  for (const job of combined) {
    const res = await db
      .insert(jobListings)
      .values({
        id: `job-${crypto.randomUUID()}`,
        title: job.title,
        company: job.company,
        location: job.location,
        jobType: job.jobType,
        category: job.category,
        salary: job.salary,
        url: job.url,
        source: job.source,
        tags: job.tags,
        status: "new",
        publishedAt: Number.isNaN(job.publishedAt.getTime())
          ? new Date()
          : job.publishedAt,
        fetchedAt: new Date(),
      })
      .onConflictDoNothing({ target: jobListings.url })
      .returning({ id: jobListings.id });
    insertedCount += res.length;
  }

  const latest = await db
    .select()
    .from(jobListings)
    .orderBy(desc(jobListings.publishedAt))
    .limit(50);

  return { insertedCount, totalCount: latest.length };
}
