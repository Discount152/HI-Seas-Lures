"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import PageHeroBand from "@/components/layout/PageHeroBand";
import { buttonClasses, Container } from "@/components/ui";
import { fetchStoriesBlocks, type StoriesBlock } from "@/lib/api";
import { mediaUrl } from "@/lib/urls";

function BlockRenderer({ block }: { block: StoriesBlock }) {
  if (block.type === "text") {
    return (
      <div className="prose prose-slate max-w-none">
        <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{block.content || ""}</p>
      </div>
    );
  }
  if (block.type === "image" && block.image_url) {
    return (
      <div className="rounded-xl overflow-hidden border border-slate-200/70 shadow-[var(--shadow-soft)]">
        <img src={mediaUrl(block.image_url)} alt="" className="w-full h-auto object-cover" loading="lazy" />
      </div>
    );
  }
  if (block.type === "video" && block.content) {
    const embedUrl = block.content.includes("/embed/")
      ? block.content
      : block.content.replace("youtube.com/watch?v=", "youtube.com/embed/").replace("youtu.be/", "youtube.com/embed/");
    return (
      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-200/70 shadow-[var(--shadow-soft)] bg-slate-900">
        <iframe
          src={embedUrl}
          title="Video"
          className="absolute inset-0 w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  return null;
}

export default function StoriesPage() {
  const [blocks, setBlocks] = useState<StoriesBlock[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStoriesBlocks()
      .then(setBlocks)
      .catch(() => setBlocks([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="Stories"
        subtitle="From the water"
        slot="stories_hero"
        imageClassName="object-[center_45%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
          </div>
        ) : blocks.length === 0 ? (
          <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-8 shadow-[var(--shadow-float)] text-center md:p-12">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Coming soon</h2>
            <p className="text-slate-600 mb-6">Stories and reports from the field are on the way.</p>
            <Link href="/" className={buttonClasses({ variant: "secondary", size: "md" })}>
              Back to Home
            </Link>
          </div>
        ) : (
          <div className="space-y-10 md:space-y-14">
            {blocks.map((block) => (
              <section key={block.id} className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 md:p-10 shadow-[var(--shadow-soft)]">
                <BlockRenderer block={block} />
              </section>
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}
