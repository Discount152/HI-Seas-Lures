"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { Product } from "@/lib/api";
import { djangoMediaUrl } from "@/lib/django";

export const ROTATOR_AUTOPLAY_MS = 4000;

type ProductImageRotatorProps = {
  products: Product[];
  maxItems: number;
  autoplayMs: number;
  mode: "ordered" | "random-on-mount";
  linkTo?: string;
};

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export default function ProductImageRotator({
  products,
  maxItems,
  autoplayMs,
  mode,
  linkTo,
}: ProductImageRotatorProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const shuffledRef = useRef<Product[] | null>(null);

  const items = useMemo(() => {
    if (mode === "random-on-mount" && products.length > 0) {
      if (shuffledRef.current === null) {
        shuffledRef.current = shuffle(products).slice(0, maxItems);
      }
      return shuffledRef.current;
    }
    shuffledRef.current = null;
    return products.slice(0, maxItems);
  }, [products, maxItems, mode]);

  const count = items.length;

  const goNext = useCallback(
    () => setIndex((i) => (i + 1) % count),
    [count]
  );
  const goPrev = useCallback(
    () => setIndex((i) => (i - 1 + count) % count),
    [count]
  );

  useEffect(() => {
    if (count <= 1 || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), autoplayMs);
    return () => clearInterval(id);
  }, [count, autoplayMs, paused]);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    const delta = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(delta) > 40) {
      if (delta > 0) goPrev();
      else goNext();
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    const wrapper = e.currentTarget;
    setTimeout(() => {
      if (!wrapper.contains(document.activeElement)) setPaused(false);
    }, 0);
  };

  if (count === 0) {
    return (
      <div className="relative w-full h-56 bg-slate-100 flex items-center justify-center p-3 rounded-t-3xl">
        <span className="text-slate-300 text-sm">—</span>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-white flex flex-col"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={handleBlur}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      tabIndex={0}
      role="region"
      aria-label="Product image carousel"
    >
      <div className="relative h-56 overflow-hidden rounded-t-3xl">
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{
            width: `${count * 100}%`,
            transform: `translateX(-${(index * 100) / count}%)`,
          }}
        >
          {items.map((p) => (
            <div
              key={p.id}
              className="flex-shrink-0 h-full flex items-center justify-center p-3"
              style={{ width: `${100 / count}%` }}
            >
              <Link
                href={linkTo ?? `/products/${p.slug}`}
                className="block w-full h-full focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-inset rounded-lg overflow-hidden"
              >
                <img
                  src={djangoMediaUrl(p.image_url)}
                  alt={p.name}
                  className="h-full w-full object-cover"
                  loading="lazy"
                  draggable={false}
                />
              </Link>
            </div>
          ))}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                goPrev();
              }}
              className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white"
              aria-label="Previous slide"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                goNext();
              }}
              className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/30 hover:bg-black/50 text-white flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-white"
              aria-label="Next slide"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="flex items-center justify-center gap-2 py-2">
          <div className="flex gap-1.5" role="tablist" aria-label="Slide indicators">
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                role="tab"
                aria-selected={i === index}
                aria-label={`Slide ${i + 1}`}
                onClick={(e) => {
                  e.preventDefault();
                  setIndex(i);
                }}
                className={`w-2 h-2 rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-1 ${
                  i === index ? "bg-slate-700" : "bg-slate-300 hover:bg-slate-400"
                }`}
              />
            ))}
          </div>
          <span className="hidden sm:block text-xs text-slate-500 ml-2">
            {index + 1}/{count}
          </span>
        </div>
      )}
    </div>
  );
}
