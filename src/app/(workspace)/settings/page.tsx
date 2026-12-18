import { Suspense } from "react";
import { getCachedSettingsPayload } from "@/lib/cached-data";
import { SettingsClient } from "@/components/settings-client";
import { SettingsSkeleton } from "@/components/page-skeleton";

async function SettingsContent() {
  const initialPrefs = await getCachedSettingsPayload();
  return <SettingsClient initialPrefs={initialPrefs} />;
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}
