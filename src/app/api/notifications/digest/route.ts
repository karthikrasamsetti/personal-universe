import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { userPreferences } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { runNightlyDigest } from "@/lib/digest";

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

  const db = getDb();
  const [prefs] = await db
    .select({ webhookSecret: userPreferences.webhookSecret })
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  const authorizedByWebhook =
    Boolean(token) &&
    Boolean(prefs?.webhookSecret) &&
    token === prefs?.webhookSecret;

  if (!session && !authorizedByWebhook) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await runNightlyDigest();
  return NextResponse.json(result);
}
