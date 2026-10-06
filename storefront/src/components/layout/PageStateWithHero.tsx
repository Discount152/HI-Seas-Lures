"use client";

import type { ReactNode } from "react";
import PageHeroBand from "./PageHeroBand";
import { Container } from "@/components/ui";
import { useSiteImages } from "@/contexts/SiteImagesContext";

const DEFAULT_HERO_IMAGE_CLASS = "object-[center_45%]";

export type PageStateWithHeroProps = {
  title: string;
  subtitle?: string;
  /** Optional eyebrow (e.g. "Lure Finder") */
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
  imageSrc,
  imageClassName = DEFAULT_HERO_IMAGE_CLASS,
  children,
}: PageStateWithHeroProps) {
  const { getSiteImageUrl } = useSiteImages();
  const heroSrc = imageSrc ?? (getSiteImageUrl("shop_hero") || undefined);
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={title}
        subtitle={subtitle}
        eyebrow={eyebrow}
        slot={heroSrc ? undefined : "shop_hero"}
        imageSrc={heroSrc}
        imageClassName={imageClassName}
      />
      <Container className="mt-8 md:mt-12 pb-12">
        {children}
      </Container>
    </div>
  );
}
