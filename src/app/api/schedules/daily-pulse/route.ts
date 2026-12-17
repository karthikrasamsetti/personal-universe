import { handleSchedule } from "@vercel/schedules";
import { runDailyPulseRefresh } from "@/lib/pulse";

export const POST = handleSchedule(async (metadata) => {
  console.log(
    `[Schedule] ${metadata.name} (${metadata.executionId}) running at ${metadata.scheduledAt.toISOString()}`
  );
  await runDailyPulseRefresh();
});
