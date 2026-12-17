import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { APIError } from "better-auth/api";
import { count } from "drizzle-orm";
import { getDb } from "@/db";
import * as schema from "@/db/schema";

let _auth: ReturnType<typeof createAuth> | null = null;

function createAuth() {
  const db = getDb();
  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "pg",
      schema,
    }),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
    },
    session: {
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async () => {
            // Single-owner private universe: allow the very first account to register,
            // then lock sign-ups so only the owner can log in.
            const [{ total }] = await db
              .select({ total: count() })
              .from(schema.user);
            if (Number(total) >= 1) {
              throw new APIError("FORBIDDEN", {
                message:
                  "This Personal Universe is locked to its owner account. Sign in instead.",
              });
            }
          },
        },
      },
    },
    plugins: [nextCookies()],
  });
}

export function getAuth() {
  if (!_auth) {
    _auth = createAuth();
  }
  return _auth;
}
