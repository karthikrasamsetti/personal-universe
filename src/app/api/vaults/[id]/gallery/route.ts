import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { interestVaults } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";

const AddPhotoSchema = z.object({
  url: z.string().min(1),
  caption: z.string().default(""),
  setAsCover: z.boolean().default(false),
  setAsAvatar: z.boolean().default(false),
});

export async function GET(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim();
  if (!q) {
    return NextResponse.json({ results: [] });
  }

  const results: Array<{ url: string; caption: string; source: string }> = [];
  const seen = new Set<string>();

  // 1. Wikipedia multi-article HD media-list search
  try {
    const wikiSearchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(q)}&limit=4&format=json`,
      { headers: { "User-Agent": "PersonalUniverseApp/1.0" } }
    );

    if (wikiSearchRes.ok) {
      const data = await wikiSearchRes.json();
      const titles: string[] = Array.isArray(data?.[1]) ? data[1] : [];

      for (const title of titles.slice(0, 4)) {
        const mediaRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/media-list/${encodeURIComponent(title.replace(/\s+/g, "_"))}`,
          { headers: { "User-Agent": "PersonalUniverseApp/1.0" } }
        );
        if (!mediaRes.ok) continue;
        const mediaData = await mediaRes.json();
        const items = (mediaData?.items ?? []).filter(
          (it: { type?: string; srcset?: Array<{ src?: string }> }) =>
            it.type === "image" && it.srcset?.length
        );

        for (const it of items) {
          const itemTitle = String(it.title ?? "");
          if (/\.svg$|flag|icon|logo|symbol|map|coat|emblem|blank/i.test(itemTitle)) {
            continue;
          }
          const bestSrc = it.srcset[it.srcset.length - 1]?.src;
          if (!bestSrc) continue;
          const url = bestSrc.startsWith("//") ? `https:${bestSrc}` : bestSrc;
          if (seen.has(url)) continue;
          seen.add(url);

          const caption = String(
            it.caption?.text ??
              itemTitle.replace(/^File:/, "").replace(/\.[a-zA-Z0-9]+$/, "")
          )
            .replace(/_/g, " ")
            .trim()
            .slice(0, 120);

          results.push({ url, caption, source: `Wikipedia · ${title}` });
          if (results.length >= 16) break;
        }
        if (results.length >= 16) break;
      }
    }
  } catch (err) {
    console.warn("[Gallery Wikipedia] Error:", err);
  }

  // 2. Openverse public domain / CC high-res photo search
  try {
    const ovRes = await fetch(
      `https://api.openverse.org/v1/images/?q=${encodeURIComponent(q)}&page_size=10`,
      { headers: { "User-Agent": "PersonalUniverseApp/1.0" } }
    );
    if (ovRes.ok) {
      const ovData = await ovRes.json();
      const ovItems = Array.isArray(ovData?.results) ? ovData.results : [];
      for (const item of ovItems) {
        const url = String(item.url || item.thumbnail || "");
        if (!url || seen.has(url)) continue;
        seen.add(url);
        results.push({
          url,
          caption: String(item.title || q).slice(0, 120),
          source: `Openverse · ${item.source || "HD"}`,
        });
      }
    }
  } catch (err) {
    console.warn("[Gallery Openverse] Error:", err);
  }

  return NextResponse.json({ results: results.slice(0, 24) });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json();
  const parsed = AddPhotoSchema.parse(body);
  const db = getDb();

  const [vault] = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.id, id))
    .limit(1);

  if (!vault) {
    return NextResponse.json({ error: "Vault not found" }, { status: 404 });
  }

  const currentGallery = vault.metadata?.gallery ?? [];
  const exists = currentGallery.some((g) => g.url === parsed.url);
  const nextGallery = exists
    ? currentGallery
    : [{ url: parsed.url, caption: parsed.caption }, ...currentGallery];

  const [updated] = await db
    .update(interestVaults)
    .set({
      coverUrl: parsed.setAsCover ? parsed.url : vault.coverUrl,
      imageUrl: parsed.setAsAvatar ? parsed.url : vault.imageUrl,
      metadata: {
        ...vault.metadata,
        gallery: nextGallery,
      },
      updatedAt: new Date(),
    })
    .where(eq(interestVaults.id, id))
    .returning();

  return NextResponse.json({ vault: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const urlToRemove = searchParams.get("url");
  if (!urlToRemove) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 });
  }

  const db = getDb();
  const [vault] = await db
    .select()
    .from(interestVaults)
    .where(eq(interestVaults.id, id))
    .limit(1);

  if (!vault) {
    return NextResponse.json({ error: "Vault not found" }, { status: 404 });
  }

  const nextGallery = (vault.metadata?.gallery ?? []).filter(
    (g) => g.url !== urlToRemove
  );

  const [updated] = await db
    .update(interestVaults)
    .set({
      metadata: {
        ...vault.metadata,
        gallery: nextGallery,
      },
      updatedAt: new Date(),
    })
    .where(eq(interestVaults.id, id))
    .returning();

  return NextResponse.json({ vault: updated });
}
