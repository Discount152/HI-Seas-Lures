"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import PageStateWithHero from "@/components/layout/PageStateWithHero";
import { Container } from "@/components/ui";
import { fetchBlogPost, type BlogPostDetail } from "@/lib/api";

export default function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const [post, setPost] = useState<BlogPostDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetchBlogPost(slug)
      .then(setPost)
      .catch(() => setPost(null))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <PageStateWithHero title="Blog">
        <div className="flex min-h-[40vh] items-center justify-center">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
        </div>
      </PageStateWithHero>
    );
  }

  if (!post) {
    return (
      <PageStateWithHero title="Blog">
        <div className="flex min-h-[40vh] flex-col items-center justify-center text-center">
          <h2 className="text-xl font-semibold text-slate-900 mb-2">Post not found</h2>
          <Link href="/blog" className="text-slate-600 underline hover:text-slate-900">
            Back to blog
          </Link>
        </div>
      </PageStateWithHero>
    );
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={post.title}
        subtitle={post.published_at ? new Date(post.published_at).toLocaleDateString() : undefined}
        imageSrc="/images/shop-hero.png"
        imageClassName="object-center"
      />
      <Container className="mt-8 md:mt-12 pb-12">
        <nav className="mb-6 text-sm text-slate-500">
          <Link href="/blog" className="hover:text-slate-700">Blog</Link>
          <span className="mx-2">/</span>
          <span className="text-slate-900">{post.title}</span>
        </nav>
        <article className="prose prose-slate max-w-none">
          {post.excerpt && <p className="text-lg text-slate-600">{post.excerpt}</p>}
          <div className="mt-6 whitespace-pre-wrap text-slate-700">{post.body}</div>
        </article>
      </Container>
    </div>
  );
}
