"use client";

import Container from "@/components/ui/Container";
import type { ReactNode } from "react";

type Props = {
  title: string;
  subtitle?: string;
  imageSrc?: string;
  children?: ReactNode;
};

/**
 * Builder hero band — matches home Hero overlay and typography
 * so the builder feels like the same site. Uses design tokens only.
 */
export default function BuilderHeroBand({
  title,
  subtitle,
  imageSrc = "/images/builder-hero.jpg",
  children,
}: Props) {
  return (
    <section className="relative isolate overflow-hidden text-white">
      <img
        src={imageSrc}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        onError={(e) => {
          console.error("Builder hero image failed to load:", imageSrc);
          (e.target as HTMLImageElement).style.display = "none";
        }}
      />
      {/* Same gradient as home Hero for consistency */}
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/80" />

      <div className="relative h-[220px] sm:h-[260px] md:h-[300px]">
        <Container className="flex h-full flex-col justify-center pt-28 sm:pt-32 md:pt-36">
        <div className="text-center">
          <p className="hero-text-shadow text-xs uppercase tracking-[0.35em] text-white/80 mb-2">
            Bait Builder
          </p>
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
