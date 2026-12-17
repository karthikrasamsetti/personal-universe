import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { count } from "drizzle-orm";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/db";
import { user } from "@/db/schema";

export async function getSessionOrNull() {
  try {
    const session = await getAuth().api.getSession({
      headers: await headers(),
    });
    return session;
  } catch {
    return null;
  }
}

export async function requireOwnerSession() {
  const session = await getSessionOrNull();
  if (!session) {
    redirect("/sign-in");
  }
  return session;
}

export async function hasOwnerAccount(): Promise<boolean> {
  const [{ total }] = await getDb().select({ total: count() }).from(user);
  return Number(total) > 0;
}
