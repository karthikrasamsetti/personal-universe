import { NextResponse } from "next/server";
import { getSessionOrNull } from "@/lib/session";
import { ALL_CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

export async function POST() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  invalidateCacheTags(...ALL_CACHE_TAGS);

  return NextResponse.json({
    revalidated: true,
    tags: ALL_CACHE_TAGS,
    timestamp: new Date().toISOString(),
  });
}
