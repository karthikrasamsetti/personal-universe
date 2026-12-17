import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getSessionOrNull, hasOwnerAccount } from "@/lib/session";
import { AuthCard } from "@/components/auth-card";
import { BrandLogo } from "@/components/brand-logo";

async function AuthGate() {
  const session = await getSessionOrNull();
  if (session) {
    redirect("/pulse");
  }
  const ownerExists = await hasOwnerAccount();
  return <AuthCard ownerExists={ownerExists} />;
}

export default function SignInPage() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[#07090e] px-5 py-12">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.12),_transparent_55%)]" />

      <div className="relative z-10 mb-6 flex w-full max-w-md items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Landing
        </Link>
        <Link href="/" className="inline-flex items-center gap-2">
          <BrandLogo size={28} />
          <span className="text-xs font-bold text-white">Personal Universe</span>
        </Link>
      </div>

      <div className="relative z-10 flex w-full justify-center">
        <Suspense
          fallback={
            <div className="h-96 w-full max-w-md animate-pulse rounded-3xl border border-white/10 bg-[#0e121b]" />
          }
        >
          <AuthGate />
        </Suspense>
      </div>
    </div>
  );
}
