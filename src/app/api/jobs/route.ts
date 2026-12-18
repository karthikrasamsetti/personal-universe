import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { jobListings } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { refreshLatestJobs } from "@/lib/jobs";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const CreateJobSchema = z.object({
  title: z.string().min(1),
  company: z.string().min(1),
  location: z.string().default("Remote / India"),
  jobType: z.string().default("Full-time"),
  category: z.enum(["software", "ai", "india", "remote"]).default("software"),
  salary: z.string().default(""),
  url: z.string().url(),
  tags: z.array(z.string()).default(["Software"]),
  notes: z.string().default(""),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const jobs = await db
    .select()
    .from(jobListings)
    .orderBy(desc(jobListings.publishedAt))
    .limit(80);

  return NextResponse.json({ jobs });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));

  if (body?.action === "sync") {
    const result = await refreshLatestJobs();
    invalidateCacheTags(CACHE_TAGS.jobs);
    const db = getDb();
    const jobs = await db
      .select()
      .from(jobListings)
      .orderBy(desc(jobListings.publishedAt))
      .limit(80);
    return NextResponse.json({ ...result, jobs });
  }

  const parsed = CreateJobSchema.parse(body);
  const db = getDb();
  const [created] = await db
    .insert(jobListings)
    .values({
      id: `job-${crypto.randomUUID()}`,
      title: parsed.title,
      company: parsed.company,
      location: parsed.location,
      jobType: parsed.jobType,
      category: parsed.category,
      salary: parsed.salary,
      url: parsed.url,
      source: "Manual",
      tags: parsed.tags,
      status: "saved",
      notes: parsed.notes,
    })
    .onConflictDoNothing({ target: jobListings.url })
    .returning();

  invalidateCacheTags(CACHE_TAGS.jobs);
  return NextResponse.json({ job: created }, { status: 201 });
}

export async function PATCH(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const id = String(body.id ?? "");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(jobListings)
    .where(eq(jobListings.id, id))
    .limit(1);

  if (!existing) {
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const [updated] = await db
    .update(jobListings)
    .set({
      status: body.status ?? existing.status,
      notes: body.notes ?? existing.notes,
    })
    .where(eq(jobListings.id, id))
    .returning();

  invalidateCacheTags(CACHE_TAGS.jobs);
  return NextResponse.json({ job: updated });
}

export async function DELETE(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(jobListings).where(eq(jobListings.id, id));
  invalidateCacheTags(CACHE_TAGS.jobs);
  return NextResponse.json({ deleted: true });
}
