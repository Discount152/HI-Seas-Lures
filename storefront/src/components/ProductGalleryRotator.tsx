"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import type { Product } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";

const AUTOPLAY_MS = 4000;

type ProductGalleryRotatorProps = {
  product: Product;
  autoplayMs?: number;
};

function buildImageList(product: Product): { url: string; alt: string }[] {
  if (product.images && product.images.length > 0) {
    return product.images.map((img) => ({
      url: img.url,
      alt: img.alt || product.name,
    }));
  }
  if (product.image_url) {
    return [{ url: product.image_url, alt: product.name }];
  }
  return [];
}

export default function ProductGalleryRotator({
  product,
  autoplayMs = AUTOPLAY_MS,
}: ProductGalleryRotatorProps) {
  const images = buildImageList(product);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  const count = images.length;
  const goNext = useCallback(
    () => setIndex((i) => (i + 1) % count),
    [count]
  );
  const goPrev = useCallback(
    () => setIndex((i) => (i - 1 + count) % count),
    [count]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { rootMargin: "50px", threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (count <= 1 || paused || !inView) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), autoplayMs);
    return () => clearInterval(id);
  }, [count, autoplayMs, paused, inView]);

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const wrapper = e.currentTarget;
    setTimeout(() => {
      if (!wrapper.contains(document.activeElement)) setPaused(false);
    }, 0);
  };

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (count <= 1) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNext();
      }
    },
    [count, goPrev, goNext]
  );

  if (count === 0) {
    return (
      <div className="relative w-full h-36 bg-slate-100 flex items-center justify-center rounded-xl overflow-hidden">
        <span className="text-slate-300 text-sm">&mdash;</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full h-36 rounded-xl overflow-hidden bg-slate-100 border border-slate-200/70"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={handleBlur}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={`Image carousel for ${product.name}`}
    >
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        Image {index + 1} of {count}
      </span>
      <div
        className="flex h-full shrink-0 transition-transform duration-300 ease-out"
        style={{
          width: `${count * 100}%`,
          transform: `translateX(-${(index * 100) / count}%)`,
        }}
      >
        {images.map((img, i) => (
          <div
            key={i}
            className="flex-shrink-0 h-full overflow-hidden relative"
            style={{ width: `${100 / count}%` }}
          >
            <Image
              src={djangoMediaUrl(img.url)}
              alt={img.alt}
              fill
              className="object-cover"
              sizes="(max-width: 768px) 50vw, 25vw"
              loading={i === 0 ? "eager" : "lazy"}
              draggable={false}
            />
          </div>
        ))}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goPrev();
            }}
            className="absolute left-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white"
            aria-label="Previous image in carousel"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              goNext();
            }}
            className="absolute right-1 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white"
            aria-label="Next image in carousel"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </>
      )}
    </div>
  );
}
