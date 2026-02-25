/**
 * GET /api/blog - List published blog posts.
 * GET /api/blog/:slug - Blog post detail.
 */
import type { Context } from "hono";
import { eq, and, desc, sql, lte, or, isNull } from "drizzle-orm";
import { getDb } from "../db";
import { blogPost } from "../schema/store";
import type { Env } from "../env";

const PER_PAGE = 10;

export async function getBlogList(c: Context<{ Bindings: Env }>) {
  const url = new URL(c.req.url);
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const now = new Date();

  const db = getDb(c.env.DATABASE_URL);

  const publishedWhere = or(
    isNull(blogPost.publishedAt),
    lte(blogPost.publishedAt, now)
  );
  const countResult = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(blogPost)
    .where(and(eq(blogPost.isPublished, true), publishedWhere!));
  const totalCount = countResult[0]?.count ?? 0;

  const posts = await db
    .select({
      id: blogPost.id,
      title: blogPost.title,
      slug: blogPost.slug,
      excerpt: blogPost.excerpt,
      publishedAt: blogPost.publishedAt,
    })
    .from(blogPost)
    .where(and(eq(blogPost.isPublished, true), publishedWhere!))
    .orderBy(desc(blogPost.publishedAt))
    .limit(PER_PAGE + 1)
    .offset((page - 1) * PER_PAGE);

  const items = posts.slice(0, PER_PAGE).map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    excerpt: p.excerpt ?? "",
    published_at: p.publishedAt?.toISOString() ?? null,
  }));

  return c.json({
    posts: items,
    page,
    num_pages: Math.ceil(totalCount / PER_PAGE),
    count: totalCount,
    has_next: page * PER_PAGE < totalCount,
    has_previous: page > 1,
  });
}

export async function getBlogDetail(c: Context<{ Bindings: Env }>) {
  const slug = c.req.param("slug");
  const now = new Date();

  const db = getDb(c.env.DATABASE_URL);

  const detailWhere = or(
    isNull(blogPost.publishedAt),
    lte(blogPost.publishedAt, now)
  );
  const [post] = await db
    .select()
    .from(blogPost)
    .where(and(eq(blogPost.slug, slug), eq(blogPost.isPublished, true), detailWhere!))
    .limit(1);

  if (!post) return c.json({ error: "Not found" }, 404);

  return c.json({
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "",
    body: post.body ?? "",
    published_at: post.publishedAt?.toISOString() ?? null,
    updated_at: post.updatedAt?.toISOString() ?? "",
  });
}
