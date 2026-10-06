"use client";

import { useState, useEffect } from "react";
import { Container } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useSiteImages } from "@/contexts/SiteImagesContext";
import type { ReactNode } from "react";

export type PageHeroBandProps = {
  title: string;
  subtitle?: string;
  /** Optional small label above the title (e.g. "Lure Finder") */
  eyebrow?: string;
  /** Site image slot (hero_banner, shop_hero, builder_hero, etc.) — used when imageSrc not set */
  slot?: string;
  imageSrc?: string;
  /** Fallback when imageSrc fails (e.g. during migration when media is unavailable) */
  imageFallbackSrc?: string;
  /** Optional class for the background image (e.g. object-[center_40%] to center horizon) */
  imageClassName?: string;
  children?: ReactNode;
};

/**
 * Shared page hero band — same structure and design across all content pages.
 * Nav bar and logo sit on top; each page supplies its own image (via slot or imageSrc), title, and optional subtitle/eyebrow.
 * Uses design tokens only. Image uses object-cover with 50% vertical position by default; override with imageClassName if needed.
 */
export default function PageHeroBand({
  title,
  subtitle,
  eyebrow,
  slot,
  imageSrc: imageSrcProp,
  imageFallbackSrc: imageFallbackSrcProp,
  imageClassName,
  children,
}: PageHeroBandProps) {
  const { getSiteImageUrl, getSiteImageObjectPosition } = useSiteImages();
  const resolvedSlot = slot ?? (imageSrcProp ? undefined : "builder_hero");
  const imageSrc = imageSrcProp ?? (resolvedSlot ? getSiteImageUrl(resolvedSlot) : "");
  const imageFallbackSrc = imageFallbackSrcProp ?? getSiteImageUrl("shop_hero");
  const objectPosition = resolvedSlot ? getSiteImageObjectPosition(resolvedSlot) : "center 50%";
  const [src, setSrc] = useState(imageSrc || imageFallbackSrc || "");
  useEffect(() => {
    setSrc(imageSrc || imageFallbackSrc || "");
  }, [imageSrc, imageFallbackSrc]);
  const showImage = Boolean(src);
  return (
    <section className="relative isolate overflow-hidden text-white">
      <div className="absolute inset-0 bg-slate-900" />
      {showImage && (
        <img
          src={src}
          alt=""
          className={cn("absolute inset-0 h-full w-full object-cover", imageClassName)}
          style={{ objectPosition }}
          onError={() => {
            if (imageFallbackSrc && src !== imageFallbackSrc) setSrc(imageFallbackSrc);
          }}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/80" />

      <div className="relative h-[220px] sm:h-[260px] md:h-[300px]">
        <Container className="flex h-full flex-col justify-center pt-28 sm:pt-32 md:pt-36">
          <div className="text-center">
            {eyebrow && (
              <p className="hero-text-shadow text-xs uppercase tracking-[0.35em] text-white/80 mb-2">
                {eyebrow}
              </p>
            )}
            <h1 className="hero-text-shadow text-3xl font-semibold leading-tight sm:text-4xl lg:text-5xl mb-3">
              {title}
            </h1>
            {subtitle && (
              <p className="hero-text-shadow text-base text-white/80 sm:text-lg whitespace-pre-line">
                {subtitle}
              </p>
            )}
            {children && <div className="mt-6">{children}</div>}
          </div>
        </Container>
      </div>
    </section>
  );
}
