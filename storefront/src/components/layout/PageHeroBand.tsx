"use client";

import { Container } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ReactNode } from "react";

export type PageHeroBandProps = {
  title: string;
  subtitle?: string;
  /** Optional small label above the title (e.g. "Bait Builder") */
  eyebrow?: string;
  imageSrc?: string;
  /** Optional class for the background image (e.g. object-[center_40%] to center horizon) */
  imageClassName?: string;
  children?: ReactNode;
};

/**
 * Shared page hero band — same structure and design across all content pages.
 * Nav bar and logo sit on top; each page supplies its own image, title, and optional subtitle/eyebrow.
 * Uses design tokens only. Image uses object-cover with 50% vertical position by default; override with imageClassName if needed.
 */
export default function PageHeroBand({
  title,
  subtitle,
  eyebrow,
  imageSrc = "/images/builder-hero.jpg",
  imageClassName,
  children,
}: PageHeroBandProps) {
  return (
    <section className="relative isolate overflow-hidden text-white">
      <img
        src={imageSrc}
        alt=""
        className={cn("absolute inset-0 h-full w-full object-cover object-[center_50%]", imageClassName)}
        onError={(e) => {
          console.error("Page hero image failed to load:", imageSrc);
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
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
              <p className="hero-text-shadow text-base text-white/80 sm:text-lg">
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
