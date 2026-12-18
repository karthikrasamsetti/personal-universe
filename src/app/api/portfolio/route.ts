import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { userPreferences, type PortfolioProfile } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";
import { fetchGithubShowcase, mergePortfolioProfile } from "@/lib/portfolio";

const PortfolioAppSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().default(""),
  url: z.string().default(""),
  githubUrl: z.string().default(""),
  platform: z.string().default("Web / Mobile"),
  stack: z.array(z.string()).default([]),
  status: z.string().default("Live"),
});

const PortfolioExpSchema = z.object({
  id: z.string().min(1),
  role: z.string().min(1),
  company: z.string().default(""),
  period: z.string().default(""),
  highlights: z.array(z.string()).default([]),
});

const UpdatePortfolioSchema = z.object({
  headline: z.string().optional(),
  bio: z.string().optional(),
  location: z.string().optional(),
  githubUsername: z.string().optional(),
  linkedinUrl: z.string().optional(),
  resumeUrl: z.string().optional(),
  email: z.string().optional(),
  isPublicPortfolio: z.boolean().optional(),
  skills: z.array(z.string()).optional(),
  apps: z.array(PortfolioAppSchema).optional(),
  experience: z.array(PortfolioExpSchema).optional(),
  achievements: z.array(z.string()).optional(),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const portfolio = mergePortfolioProfile(prefs?.portfolioProfile);
  const github = await fetchGithubShowcase(portfolio.githubUsername);

  return NextResponse.json({
    displayName: prefs?.displayName ?? "Karthik",
    portfolio,
    github,
  });
}

export async function PATCH(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = UpdatePortfolioSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid portfolio payload" },
      { status: 400 }
    );
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const current = mergePortfolioProfile(existing?.portfolioProfile);
  const nextProfile: PortfolioProfile = {
    ...current,
    ...parsed.data,
  };

  await db
    .insert(userPreferences)
    .values({
      id: "owner",
      portfolioProfile: nextProfile,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userPreferences.id,
      set: {
        portfolioProfile: nextProfile,
        updatedAt: new Date(),
      },
    });

  invalidateCacheTags(CACHE_TAGS.journey, CACHE_TAGS.preferences);
  const github = await fetchGithubShowcase(nextProfile.githubUsername);

  return NextResponse.json({
    portfolio: nextProfile,
    github,
  });
}
