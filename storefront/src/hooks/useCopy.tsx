"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { fetchStorefrontCopy, type StorefrontCopyMap } from "@/lib/api";
import { useLanguage } from "@/contexts/LanguageContext";

const CopyContext = createContext<StorefrontCopyMap | null>(null);

export function CopyProvider({
  children,
  initialCopy,
}: {
  children: ReactNode;
  initialCopy?: StorefrontCopyMap;
}) {
  const { locale, hydrated } = useLanguage();
  const [copy, setCopy] = useState<StorefrontCopyMap>(initialCopy ?? {});

  useEffect(() => {
    if (!hydrated) return;
    let cancelled = false;
    fetchStorefrontCopy({ locale })
      .then((data) => {
        if (!cancelled) setCopy(data);
      })
      .catch(() => {
        if (!cancelled) setCopy({});
      });
    return () => {
      cancelled = true;
    };
  }, [locale, hydrated]);

  return <CopyContext.Provider value={copy}>{children}</CopyContext.Provider>;
}

export function useCopy(key: string, fallback: string): string {
  const copy = useContext(CopyContext);
  if (!copy) return fallback;
  const value = copy[key];
  return value !== undefined && value !== "" ? value : fallback;
}
