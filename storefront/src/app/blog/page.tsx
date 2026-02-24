"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { fetchBlogPosts, type BlogPostSummary } from "@/lib/api";

export default function BlogPage() {
  const [posts, setPosts] = useState<BlogPostSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [numPages, setNumPages] = useState(1);

  useEffect(() => {
    setLoading(true);
    fetchBlogPosts(page)
      .then((data) => {
        setPosts(data.posts);
        setNumPages(data.num_pages);
      })
      .catch(() => setPosts([]))
      .finally(() => setLoading(false));
  }, [page]);

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Blog"
        subtitle="Angler resources & updates"
        imageSrc="/images/shop-hero.png"
        imageClassName="object-center"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        ) : posts.length === 0 ? (
          <p className="text-slate-500 text-center py-12">No posts yet. Check back soon.</p>
        ) : (
          <div className="space-y-8">
            {posts.map((post) => (
              <article key={post.id} className="border-b border-slate-200/70 pb-8">
                <Link href={`/blog/${post.slug}`} className="group block">
                  <h2 className="text-xl font-semibold text-slate-900 group-hover:text-slate-700">
                    {post.title}
                  </h2>
                  {post.published_at && (
                    <time className="text-sm text-slate-500" dateTime={post.published_at}>
                      {new Date(post.published_at).toLocaleDateString()}
                    </time>
                  )}
                  {post.excerpt && (
                    <p className="mt-2 text-slate-600 text-sm">{post.excerpt}</p>
                  )}
                </Link>
              </article>
            ))}
            {numPages > 1 && (
              <div className="flex justify-center gap-2 pt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-4 py-2 rounded border border-slate-200 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-slate-600">
                  {page} / {numPages}
                </span>
                <button
                  type="button"
                  disabled={page >= numPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 rounded border border-slate-200 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </Container>
    </div>
  );
}
