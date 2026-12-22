import { Suspense } from "react";
import { requireOwnerSession } from "@/lib/session";
import { getTodayDashboardData } from "@/lib/today";
import { TodayDashboardClient } from "@/components/today-dashboard-client";
import { PageSkeleton } from "@/components/page-skeleton";

async function TodayContent() {
  await requireOwnerSession();
  const data = await getTodayDashboardData();
  return <TodayDashboardClient initialData={data} />;
}

export default function TodayPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TodayContent />
    </Suspense>
  );
}
