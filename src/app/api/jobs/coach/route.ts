import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { generateText, Output } from "ai";
import { z } from "zod";
import { getDb } from "@/db";
import { jobListings } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { FAST_MODEL, resolveLanguageModel } from "@/lib/ai";

const DEFAULT_SKILLS = [
  "qa automation",
  "performance engineering",
  "playwright",
  "selenium",
  "cypress",
  "k6",
  "jmeter",
  "gatling",
  "api testing",
  "ai in qa",
  "llm evaluation",
  "self-healing tests",
  "typescript",
  "javascript",
  "java",
  "python",
  "ci/cd",
  "4+ years experience",
];

const CoachSchema = z.object({
  matchScore: z.number().min(0).max(100),
  strengths: z.array(z.string()),
  gapsToReview: z.array(z.string()),
  interviewQuestions: z.array(z.string()),
  pitchSummary: z.string(),
});

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const jobId = String(body.jobId ?? "");
  const skillsText = String(body.skills ?? DEFAULT_SKILLS.join(", "));
  if (!jobId) {
    return NextResponse.json({ error: "Missing jobId" }, { status: 400 });
  }

  const db = getDb();
  const [job] = await db
    .select()
    .from(jobListings)
    .where(eq(jobListings.id, jobId))
    .limit(1);

  if (!job) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  // Try AI Gateway first; cleanly fall back to deterministic coaching if AI isn't funded
  try {
    const { output } = await generateText({
      model: resolveLanguageModel(FAST_MODEL),
      output: Output.object({ schema: CoachSchema }),
      prompt: `Evaluate job fit and generate concise interview prep for Karthik, a QA Automation & Performance Engineer with 4+ years of experience who also uses AI in QA (LLM testing, AI test generation, self-healing automation, Playwright, Selenium, JMeter/k6).
His skills: ${skillsText}
Job Title: ${job.title}
Company: ${job.company}
Location: ${job.location}
Tags: ${job.tags.join(", ")}`,
    });
    return NextResponse.json({ coach: output, mode: "ai" });
  } catch {
    const userSkills = skillsText
      .toLowerCase()
      .split(/[,\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const haystack = `${job.title} ${job.tags.join(" ")} ${job.category}`.toLowerCase();
    const matched = userSkills.filter((s) => haystack.includes(s));
    const score = Math.min(95, Math.max(58, 55 + matched.length * 10));

    return NextResponse.json({
      mode: "smart-local",
      coach: {
        matchScore: score,
        strengths:
          matched.length > 0
            ? matched.map((m) => `Direct alignment on ${m.toUpperCase()}`)
            : [
                "Strong full-stack TypeScript & Next.js architecture",
                "Hands-on AI Agents & pgvector RAG project portfolio",
              ],
        gapsToReview: [
          `Review ${job.company}'s product domain & scale expectations`,
          "Prepare 2 concise stories on debugging & system design trade-offs",
        ],
        interviewQuestions: [
          `How would you architect a scalable ${job.title} system from scratch?`,
          "Walk through a complex production performance or database issue you solved.",
          "How do you evaluate reliability, latency, and cost in modern web/AI apps?",
        ],
        pitchSummary: `Hi ${job.company} team — I'm a software engineer building production Next.js, TypeScript, Postgres, and AI-agent applications, and I'd love to contribute to the ${job.title} role.`,
      },
    });
  }
}
