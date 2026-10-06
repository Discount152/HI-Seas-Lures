"use client";

import Link from "next/link";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";

type Variant = "editorial" | "global";

export function FooterBrandMark({ variant = "editorial" }: { variant?: Variant }) {
  const { getSiteImageUrl, getSiteImageObjectPosition } = useSiteImages();
  const brandTop = useCopy("nav.brand_top", "HI Seas Lures");
  const brandBottom = useCopy("nav.brand_bottom", "Kona - Hawai'i");

  const footerLogo = getSiteImageUrl("footer_logo");
  const globalLogo = getSiteImageUrl("logo");
  const logoUrl = footerLogo || globalLogo;
  const logoSlot = footerLogo ? "footer_logo" : "logo";
  const logoPosition = logoUrl ? getSiteImageObjectPosition(logoSlot) : undefined;

  if (variant === "global") {
    return (
      <Link href="/" className="flex items-center gap-3" aria-label={brandTop}>
        {logoUrl ? (
          <img
            className="h-11 w-auto max-w-[180px] object-contain"
            src={logoUrl}
            alt={brandTop}
            style={logoPosition ? { objectPosition: logoPosition } : undefined}
          />
        ) : (
          <span>
            <span className="block text-sm font-black uppercase leading-none tracking-[0.18em] text-white">
              {brandTop}
            </span>
            {brandBottom ? (
              <span className="mt-1 block text-[0.62rem] font-semibold uppercase tracking-[0.32em] text-white/60">
                {brandBottom}
              </span>
            ) : null}
          </span>
        )}
      </Link>
    );
  }

  return (
    <Link className="brandmk" href="/" aria-label={brandTop}>
      {logoUrl ? (
        <img
          className="brand-logo"
          src={logoUrl}
          alt={brandTop}
          style={logoPosition ? { objectPosition: logoPosition } : undefined}
        />
      ) : (
        <span className="brand-text">
          <span className="brand-text-top">{brandTop}</span>
          {brandBottom ? <span className="brand-text-btm">{brandBottom}</span> : null}
        </span>
      )}
    </Link>
  );
}
