import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { jobListings } from "@/db/schema";
import { fetchGoogleNewsRss } from "@/lib/rss";

type NormalizedJob = {
  title: string;
  company: string;
  location: string;
  jobType: string;
  category: "software" | "ai" | "india" | "remote";
  salary: string;
  url: string;
  source: string;
  tags: string[];
  publishedAt: Date;
};

async function fetchRemotiveJobs(): Promise<NormalizedJob[]> {
  try {
    const res = await fetch(
      "https://remotive.com/api/remote-jobs?category=software-dev&limit=25",
      {
        headers: { "User-Agent": "PersonalUniverseApp/1.0" },
        next: { revalidate: 1800 },
      }
    );
    if (!res.ok) return [];
    const data = await res.json();
    const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
    return jobs.slice(0, 15).map((j: Record<string, unknown>) => {
      const title = String(j.title ?? "Software Engineer");
      const isAi = /\b(ai|ml|llm|agent|machine learning|python)\b/i.test(title);
      return {
        title,
        company: String(j.company_name ?? "Remote Co"),
        location: String(j.candidate_required_location ?? "Worldwide Remote"),
        jobType: String(j.job_type ?? "Full-time"),
        category: isAi ? "ai" : "remote",
        salary: String(j.salary ?? ""),
        url: String(j.url ?? ""),
        source: "Remotive",
        tags: Array.isArray(j.tags)
          ? j.tags.slice(0, 4).map((t) => String(t))
          : ["Software", "Remote"],
        publishedAt: j.publication_date
          ? new Date(String(j.publication_date))
          : new Date(),
      };
    });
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
      /(software|developer|react|next|typescript|ai|full.?stack|engineer|node)/i.test(
        `${j.title ?? ""} ${(Array.isArray(j.tags) ? j.tags.join(" ") : "")}`
      )
    );
    return filtered.slice(0, 12).map((j: Record<string, unknown>) => ({
      title: String(j.title ?? "Engineer"),
      company: String(j.company_name ?? "Tech Co"),
      location: j.remote ? "Remote / Hybrid" : String(j.location ?? "Global"),
      jobType: j.remote ? "Remote" : "Full-time",
      category: /\b(ai|ml|llm|data)\b/i.test(String(j.title ?? ""))
        ? "ai"
        : "software",
      salary: "",
      url: String(j.url ?? ""),
      source: "Arbeitnow",
      tags: Array.isArray(j.tags)
        ? j.tags.slice(0, 4).map((t) => String(t))
        : ["Engineering"],
      publishedAt: j.created_at
        ? new Date(Number(j.created_at) * 1000)
        : new Date(),
    }));
  } catch {
    return [];
  }
}

async function fetchIndiaTechHiringFeed(): Promise<NormalizedJob[]> {
  const items = await fetchGoogleNewsRss(
    "software engineer AI developer hiring India Hyderabad Bengaluru remote",
    8
  );
  return items.map((it) => ({
    title: it.title,
    company: it.source,
    location: "India / Hyderabad / Remote",
    jobType: "Hiring Update",
    category: "india",
    salary: "",
    url: it.url,
    source: "India Tech Radar",
    tags: ["India", "Tech Hiring", "Software"],
    publishedAt: it.publishedAt,
  }));
}

export async function refreshLatestJobs() {
  const db = getDb();
  const [remotive, arbeitnow, indiaFeed] = await Promise.all([
    fetchRemotiveJobs(),
    fetchArbeitnowJobs(),
    fetchIndiaTechHiringFeed(),
  ]);

  const combined = [...remotive, ...arbeitnow, ...indiaFeed].filter((j) =>
    Boolean(j.url)
  );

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
