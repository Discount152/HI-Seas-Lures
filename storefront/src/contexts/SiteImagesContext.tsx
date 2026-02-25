"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { fetchConfig } from "@/lib/api";

/** Static fallbacks when no image is set in backoffice (same as previous static paths). */
const SLOT_FALLBACKS: Record<string, string> = {
  hero_banner: "/images/hero-banner.png",
  shop_hero: "/images/shop-hero.png",
  builder_hero: "/images/builder-hero.jpg",
  logo: "/images/logo.png",
  contact_hero: "/images/contact-hero.png",
  about_hero: "/images/about-hero.png",
  value_section_banner: "/images/value-section-banner.png",
  trustbar_free_shipping: "/images/trustbar/free-shipping.png",
  trustbar_secure_checkout: "/images/trustbar/secure-checkout.png",
  trustbar_satisfaction: "/images/trustbar/satisfaction.png",
  trustbar_returns: "/images/trustbar/returns.png",
};

type SiteImagesContextValue = {
  getSiteImageUrl: (slot: string) => string;
};

const SiteImagesContext = createContext<SiteImagesContextValue | null>(null);

export function SiteImagesProvider({ children }: { children: React.ReactNode }) {
  const [siteImages, setSiteImages] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchConfig()
      .then((config) => {
        if (config.site_images && typeof config.site_images === "object") {
          setSiteImages(config.site_images);
        }
      })
      .catch(() => {});
  }, []);

  const getSiteImageUrl = (slot: string): string => {
    if (siteImages[slot]) return siteImages[slot];
    return SLOT_FALLBACKS[slot] ?? "";
  };

  const value: SiteImagesContextValue = { getSiteImageUrl };

  return (
    <SiteImagesContext.Provider value={value}>
      {children}
    </SiteImagesContext.Provider>
  );
}

export function useSiteImages() {
  const ctx = useContext(SiteImagesContext);
  if (!ctx) {
    return {
      getSiteImageUrl: (slot: string) => SLOT_FALLBACKS[slot] ?? "",
    };
  }
  return ctx;
}
