import { Suspense } from "react";
import { requireOwnerSession } from "@/lib/session";
import { getCachedQuickData } from "@/lib/cached-data";
import { QuickPopupClient } from "@/components/quick-popup-client";

async function QuickContent({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; text?: string; title?: string; url?: string }>;
}) {
  await requireOwnerSession();
  const [params, quickData] = await Promise.all([
    searchParams,
    getCachedQuickData(),
  ]);

  const rawTab = params.tab;
  const initialTab =
    rawTab === "note" || rawTab === "weight" || rawTab === "voice"
      ? rawTab
      : "spend";

  const sharedParts = [params.title, params.text, params.url]
    .map((s) => (typeof s === "string" ? s.trim() : ""))
    .filter(Boolean);
  const sharedText = sharedParts.join(" — ");

  return (
    <QuickPopupClient
      initialExpenses={quickData.expenses}
      monthlyBudget={quickData.monthlyBudget}
      targetWeightKg={quickData.targetWeightKg}
      themeMode={quickData.themeMode}
      initialTab={sharedText && !rawTab ? "voice" : initialTab}
      sharedText={sharedText}
    />
  );
}

export default function QuickPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; text?: string; title?: string; url?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="dot-canvas flex min-h-[100dvh] items-end justify-center bg-[var(--bg-canvas)] p-2 sm:items-center sm:p-4">
          <div className="surface-card h-96 w-full max-w-md animate-pulse rounded-3xl" />
        </div>
      }
    >
      <QuickContent searchParams={searchParams} />
    </Suspense>
  );
}
