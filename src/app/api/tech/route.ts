import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { notesPosts, techArticles } from "@/db/schema";
import { getSessionOrNull } from "@/lib/session";
import { refreshTechNews } from "@/lib/tech-news";
import { CACHE_TAGS, invalidateCacheTags } from "@/lib/cache-tags";

export async function GET() {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const articles = await db
    .select()
    .from(techArticles)
    .orderBy(desc(techArticles.publishedAt))
    .limit(60);

  return NextResponse.json({ articles });
}

export async function POST(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));

  if (body?.action === "save-to-studio" && body?.articleId) {
    const db = getDb();
    const [article] = await db
      .select()
      .from(techArticles)
      .where(eq(techArticles.id, String(body.articleId)))
      .limit(1);

    if (!article) {
      return NextResponse.json({ error: "Article not found" }, { status: 404 });
    }

    const postType = body.postType === "teaching" ? "teaching" : "bookmark";
    const [post] = await db
      .insert(notesPosts)
      .values({
        id: `post-${crypto.randomUUID()}`,
        title: article.title,
        content: `${article.summary ? `${article.summary}\n\n` : ""}Source: ${article.source}\nLink: ${article.url}`,
        postType,
        tags: article.tags,
        linkedVaultId: "vault-tech-teaching",
      })
      .returning();

    invalidateCacheTags(CACHE_TAGS.posts, CACHE_TAGS.pulse, CACHE_TAGS.graph);
    return NextResponse.json({ post }, { status: 201 });
  }

  const result = await refreshTechNews();
  invalidateCacheTags(CACHE_TAGS.tech);
  return NextResponse.json(result);
}

export async function PATCH(request: Request) {
  const session = await getSessionOrNull();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const id = String(body.id ?? "");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const db = getDb();
  const [updated] = await db
    .update(techArticles)
    .set({ isBookmarked: Boolean(body.isBookmarked) })
    .where(eq(techArticles.id, id))
    .returning();

  invalidateCacheTags(CACHE_TAGS.tech);
  return NextResponse.json({ article: updated });
}
