"use client";

import Image from "next/image";
import Link from "next/link";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";

export default function ValueSection() {
  const { getSiteImageUrl, getSiteImageObjectPosition } = useSiteImages();
  const storyImage = getSiteImageUrl("value_section_banner");
  const storyImagePosition = getSiteImageObjectPosition("value_section_banner");
  const eyebrow = useCopy("home.value_section.eyebrow", "Our story");
  const heading = useCopy(
    "home.value_section.heading",
    '"Every pattern gets swim-tested off the boat before it earns a spot in the shop."'
  );
  const body = useCopy("home.value_section.body", "The HI Seas crew, Kona");
  const cta = useCopy("home.value_section.cta", "Read the story");

  return (
    <section className="relative isolate overflow-hidden bg-[var(--sea-950)] px-6 py-24 text-center text-white sm:py-32 lg:px-8">
      <div className="absolute inset-0 -z-20">
        {storyImage ? (
          <Image
            src={storyImage}
            alt=""
            fill
            className="object-cover opacity-35"
            style={{ objectPosition: storyImagePosition }}
            sizes="100vw"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(circle_at_52%_0%,rgba(45,212,191,0.18),transparent_36%),linear-gradient(145deg,#06202b,#0a2a37_50%,#0f766e)]" />
        )}
      </div>
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_bottom,rgba(6,32,43,0.82),rgba(6,32,43,0.92))]" />
      <div className="mx-auto max-w-3xl">
        <p className="text-[0.68rem] font-bold uppercase tracking-[0.34em] text-[var(--teal)]">{eyebrow}</p>
        <h2 className="hs-display mt-6 text-balance text-3xl font-medium leading-tight tracking-normal sm:text-5xl">
          {heading}
        </h2>
        <p className="mt-8 text-xs font-extrabold uppercase tracking-[0.22em] text-[var(--teal)]">
          {body}
        </p>
        <Link href="/about" className="hs-btn hs-btn-ghost-light mt-10">
          {cta}
        </Link>
      </div>
    </section>
  );
}
