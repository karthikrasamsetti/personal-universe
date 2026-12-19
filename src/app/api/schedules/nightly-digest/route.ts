import { handleSchedule } from "@vercel/schedules";
import { runNightlyDigest } from "@/lib/digest";

export const POST = handleSchedule(async (metadata) => {
  console.log(
    `[Schedule] ${metadata.name} (${metadata.executionId}) running at ${metadata.scheduledAt.toISOString()}`
  );
  await runNightlyDigest();
});
