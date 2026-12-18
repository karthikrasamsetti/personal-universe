import { NextResponse } from "next/server";
import { count, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { ensureVapidKeys, sendPushNotificationToAll } from "@/lib/web-push";

const SubscriptionSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [{ publicKey }, [{ total }]] = await Promise.all([
    ensureVapidKeys(),
    getDb().select({ total: count() }).from(pushSubscriptions),
  ]);

  return NextResponse.json({
    publicKey,
    subscriptionCount: Number(total ?? 0),
  });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = SubscriptionSchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid push subscription" },
      { status: 400 }
    );
  }

  const db = getDb();
  const ua = request.headers.get("user-agent") ?? "";
  await db
    .insert(pushSubscriptions)
    .values({
      id: `push-${crypto.randomUUID()}`,
      endpoint: parsed.data.endpoint,
      keys: parsed.data.keys,
      userAgent: ua.slice(0, 200),
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: {
        keys: parsed.data.keys,
        userAgent: ua.slice(0, 200),
      },
    });

  return NextResponse.json({ subscribed: true });
}

export async function PUT() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await sendPushNotificationToAll({
    title: "Personal Universe Live Push",
    body: "Background push works! Tap to open Daily Pulse or Speak Your Day.",
    url: "/pulse?capture=voice",
  });

  return NextResponse.json(result);
}

export async function DELETE(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { endpoint } = (await request.json().catch(() => ({}))) as {
    endpoint?: string;
  };
  if (endpoint) {
    await getDb()
      .delete(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, endpoint));
  }
  return NextResponse.json({ removed: true });
}
