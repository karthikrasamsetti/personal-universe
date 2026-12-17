"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, Sparkles, Loader2, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export function AuthCard({ ownerExists }: { ownerExists: boolean }) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">(
    ownerExists ? "signin" : "signup"
  );
  const [name, setName] = useState("Karthik");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (mode === "signup") {
        const res = await authClient.signUp.email({
          name: name.trim() || "Owner",
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message ?? "Could not create owner account");
          setLoading(false);
          return;
        }
      } else {
        const res = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (res.error) {
          setError(res.error.message ?? "Invalid email or password");
          setLoading(false);
          return;
        }
      }
      router.push("/pulse");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-3xl border border-white/12 bg-[#0e121b] p-7 shadow-2xl">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-400 to-emerald-400 text-slate-950">
          {ownerExists ? (
            <Lock className="h-5 w-5" />
          ) : (
            <Sparkles className="h-5 w-5" />
          )}
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">
            {mode === "signup"
              ? "Claim Your Personal Universe"
              : "Owner Sign In"}
          </h1>
          <p className="text-xs text-slate-400">
            {ownerExists
              ? "Locked to your private owner account"
              : "First-time setup — only 1 owner account can ever be created"}
          </p>
        </div>
      </div>

      {!ownerExists && (
        <div className="mb-5 flex items-start gap-2.5 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3.5 text-xs text-emerald-200">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
          <span>
            Once you create this first account, public sign-ups automatically
            lock forever so only you can access your notes, journey, and vaults.
          </span>
        </div>
      )}

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "signup" && (
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Display Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Karthik"
              className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Email Address
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-300">
            Password
          </label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full rounded-xl border border-white/12 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-400 to-emerald-400 py-3 text-sm font-semibold text-slate-950 transition hover:opacity-95 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          {mode === "signup"
            ? "Create Owner Account & Enter"
            : "Sign In to My Universe"}
        </button>
      </form>

      {ownerExists && (
        <div className="mt-5 text-center text-xs text-slate-500">
          Single-owner protection active.{" "}
          <button
            type="button"
            onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
            className="text-slate-400 underline hover:text-slate-200"
          >
            {mode === "signin" ? "Try setup" : "Back to Sign In"}
          </button>
        </div>
      )}
    </div>
  );
}
