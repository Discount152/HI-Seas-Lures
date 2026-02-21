"use client";

import type { ReactNode } from "react";
import PageHeroBand from "./PageHeroBand";
import { Container } from "@/components/ui";

/** Shared hero image for error/loading states (same as shop family). */
const DEFAULT_HERO_IMAGE = "/images/shop-hero.png";
const DEFAULT_HERO_IMAGE_CLASS = "object-[center_45%]";

export type PageStateWithHeroProps = {
  title: string;
  subtitle?: string;
  /** Optional eyebrow (e.g. "Bait Builder") */
  eyebrow?: string;
  imageSrc?: string;
  imageClassName?: string;
  children: ReactNode;
};

/**
 * Standard layout for error, loading, and empty states: hero band (nav clearance) + main content.
 * Use this so content is never hidden behind the navbar. Same hero image as /shop and /stories.
 */
export default function PageStateWithHero({
  title,
  subtitle,
  eyebrow,
  imageSrc = DEFAULT_HERO_IMAGE,
  imageClassName = DEFAULT_HERO_IMAGE_CLASS,
  children,
}: PageStateWithHeroProps) {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={title}
        subtitle={subtitle}
        eyebrow={eyebrow}
        imageSrc={imageSrc}
        imageClassName={imageClassName}
      />
      <Container className="mt-8 md:mt-12 pb-12">
        {children}
      </Container>
    </div>
  );
}
