"use client";

import Image from "next/image";
import Link from "next/link";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";

function WaveMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 60 10"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      className={className}
      aria-hidden
    >
      <path d="M0 5c8 0 8-4 16-4s8 4 16 4 8-4 16-4 8 4 12 4" />
    </svg>
  );
}

export default function Hero() {
  const { getSiteImageUrl, getSiteImageObjectPosition } = useSiteImages();
  const heroUrl = getSiteImageUrl("hero_banner");
  const objectPosition = getSiteImageObjectPosition("hero_banner");

  const eyebrow = useCopy("home.hero.eyebrow", "Kona-poured saltwater lures");
  const headline = useCopy(
    "home.hero.headline",
    "Lures that fish as good as they look"
  );
  const subhead = useCopy(
    "home.hero.subhead",
    "Hand-poured, field-tested off the boat."
  );
  const primaryCta = useCopy("home.hero.primary_cta", "Shop all lures");
  const primaryUrl = useCopy("home.hero.primary_cta_url", "/shop");
  const legacySecondary = useCopy("home.hero.secondary_cta_builder", "Build your lure");
  const secondaryCta = useCopy("home.hero.secondary_cta", legacySecondary);
  const secondaryUrl = useCopy("home.hero.secondary_cta_url", "/lure-finder");

  return (
    <section className="relative isolate flex min-h-[620px] overflow-hidden bg-[var(--sea-950)] text-white sm:min-h-[680px]">
      <div className="absolute inset-0 -z-20">
        {heroUrl ? (
          <Image
            src={heroUrl}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover"
            style={{ objectPosition }}
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_50%_22%,rgba(45,212,191,0.24),transparent_34%),linear-gradient(145deg,#06202b,#123a4b_58%,#0f766e)]" />
        )}
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(4,20,28,0.58),rgba(4,20,28,0.28)_42%,rgba(4,20,28,0.9))]" />

      <div className="mx-auto flex w-full max-w-7xl flex-col justify-center px-6 pb-24 pt-44 text-center sm:pt-52 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <p className="inline-flex items-center justify-center gap-3 text-[0.68rem] font-bold uppercase tracking-[0.34em] text-white/80">
            <WaveMark className="h-2 w-8 text-[var(--teal)]" />
            {eyebrow}
          </p>
          <h1 className="hs-display mt-5 text-balance text-5xl font-medium leading-[0.95] tracking-normal sm:text-6xl lg:text-7xl">
            {headline}
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base font-medium leading-7 text-white/86 sm:text-lg">
            {subhead}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link href={primaryUrl} className="hs-btn hs-btn-light">
              {primaryCta}
            </Link>
            <Link href={secondaryUrl} className="hs-btn hs-btn-ghost-light">
              {secondaryCta}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
