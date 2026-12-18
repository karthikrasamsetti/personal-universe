import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { userPreferences } from "@/db/schema";
import { processVoiceSmartCapture } from "@/lib/tracker";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

const ExternalPayloadSchema = z.object({
  transcript: z.string().min(2).max(3000),
});

export async function POST(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : "";

  if (!token) {
    return NextResponse.json({ error: "Missing Bearer token" }, { status: 401 });
  }

  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  if (!prefs?.webhookSecret || token !== prefs.webhookSecret) {
    return NextResponse.json({ error: "Invalid webhook token" }, { status: 401 });
  }

  const parsed = ExternalPayloadSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Provide JSON { transcript: '...' }" },
      { status: 400 }
    );
  }

  const result = await processVoiceSmartCapture(parsed.data.transcript);
  invalidateCacheTags(CACHE_TAGS.pulse, CACHE_TAGS.posts);
  return NextResponse.json({ ok: true, ...result });
}
