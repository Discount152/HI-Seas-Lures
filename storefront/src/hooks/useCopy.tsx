"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { fetchStorefrontCopy, type StorefrontCopyMap } from "@/lib/api";

const CopyContext = createContext<StorefrontCopyMap | null>(null);

export function CopyProvider({ children }: { children: ReactNode }) {
  const [copy, setCopy] = useState<StorefrontCopyMap>({});

  useEffect(() => {
    let cancelled = false;
    fetchStorefrontCopy()
      .then((data) => {
        if (!cancelled) setCopy(data);
      })
      .catch(() => {
        if (!cancelled) setCopy({});
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return <CopyContext.Provider value={copy}>{children}</CopyContext.Provider>;
}

export function useCopy(key: string, fallback: string): string {
  const copy = useContext(CopyContext);
  if (!copy) return fallback;
  const value = copy[key];
  return value !== undefined && value !== "" ? value : fallback;
}
