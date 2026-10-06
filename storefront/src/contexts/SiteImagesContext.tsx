"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { fetchConfig } from "@/lib/api";
import { proxyImageUrl } from "@/lib/urls";

type SiteImageEntry = { url: string; object_position?: string };

type SiteImagesContextValue = {
  getSiteImageUrl: (slot: string) => string;
  getSiteImageObjectPosition: (slot: string) => string;
  /** True after first config fetch (so you can show placeholder when no URL). */
  hydrated: boolean;
};

const SiteImagesContext = createContext<SiteImagesContextValue | null>(null);

const DEFAULT_OBJECT_POSITION = "center 50%";

function parseSiteImages(
  raw: Record<string, { url: string; object_position?: string }> | undefined
): Record<string, SiteImageEntry> {
  if (!raw || typeof raw !== "object") return {};
  const next: Record<string, SiteImageEntry> = {};
  for (const [slot, value] of Object.entries(raw)) {
    if (value && typeof value === "object" && typeof value.url === "string") {
      next[slot] = {
        url: proxyImageUrl(value.url),
        object_position: value.object_position,
      };
    }
  }
  return next;
}

export function SiteImagesProvider({
  children,
  initialSiteImages,
}: {
  children: React.ReactNode;
  initialSiteImages?: Record<string, { url: string; object_position?: string }>;
}) {
  const [siteImages, setSiteImages] = useState<Record<string, SiteImageEntry>>(() =>
    parseSiteImages(initialSiteImages)
  );
  const [hydrated, setHydrated] = useState(() => Boolean(initialSiteImages));

  useEffect(() => {
    fetchConfig()
      .then((config) => {
        if (config.site_images && typeof config.site_images === "object") {
          setSiteImages(parseSiteImages(config.site_images));
        }
        setHydrated(true);
      })
      .catch(() => setHydrated(true));
  }, []);

  const getSiteImageUrl = (slot: string): string => {
    return siteImages[slot]?.url ?? "";
  };

  const getSiteImageObjectPosition = (slot: string): string => {
    return siteImages[slot]?.object_position ?? DEFAULT_OBJECT_POSITION;
  };

  const value: SiteImagesContextValue = {
    getSiteImageUrl,
    getSiteImageObjectPosition,
    hydrated,
  };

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
      getSiteImageUrl: () => "",
      getSiteImageObjectPosition: () => DEFAULT_OBJECT_POSITION,
      hydrated: true,
    };
  }
  return ctx;
}
