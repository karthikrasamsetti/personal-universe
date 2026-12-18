import {
  generateVAPIDKeys,
  sendNotification,
  setVapidDetails,
} from "web-push";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { pushSubscriptions, userPreferences } from "@/db/schema";

export async function ensureVapidKeys() {
  const envPublic = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  if (envPublic && envPrivate) {
    return { publicKey: envPublic, privateKey: envPrivate };
  }

  const db = getDb();
  const [prefs] = await db
    .select()
    .from(userPreferences)
    .where(eq(userPreferences.id, "owner"))
    .limit(1);

  if (prefs?.vapidPublicKey && prefs?.vapidPrivateKey) {
    return {
      publicKey: prefs.vapidPublicKey,
      privateKey: prefs.vapidPrivateKey,
    };
  }

  const keys = generateVAPIDKeys();
  await db
    .insert(userPreferences)
    .values({
      id: "owner",
      vapidPublicKey: keys.publicKey,
      vapidPrivateKey: keys.privateKey,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userPreferences.id,
      set: {
        vapidPublicKey: keys.publicKey,
        vapidPrivateKey: keys.privateKey,
        updatedAt: new Date(),
      },
    });

  return { publicKey: keys.publicKey, privateKey: keys.privateKey };
}

export async function sendPushNotificationToAll(payload: {
  title: string;
  body: string;
  url?: string;
}) {
  const { publicKey, privateKey } = await ensureVapidKeys();
  setVapidDetails(
    "mailto:owner@personal-universe.local",
    publicKey,
    privateKey
  );

  const db = getDb();
  const subs = await db.select().from(pushSubscriptions);
  if (subs.length === 0) return { sent: 0, total: 0 };

  let sent = 0;
  for (const sub of subs) {
    try {
      await sendNotification(
        {
          endpoint: sub.endpoint,
          keys: sub.keys,
        },
        JSON.stringify({
          title: payload.title,
          body: payload.body,
          url: payload.url || "/pulse",
        })
      );
      sent++;
    } catch (err: unknown) {
      const status = (err as { statusCode?: number })?.statusCode;
      if (status === 404 || status === 410) {
        await db
          .delete(pushSubscriptions)
          .where(eq(pushSubscriptions.id, sub.id));
      } else {
        console.warn("[WebPush] Send error:", err);
      }
    }
  }

  return { sent, total: subs.length };
}
