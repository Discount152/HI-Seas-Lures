"use client";

import { useEffect } from "react";

/** Activates BO design tokens on html/body and disables storefront flex layout on /bo routes. */
export default function BoThemeScope({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    document.documentElement.classList.add("bo-active");
    document.body.classList.add("bo-active");
    return () => {
      document.documentElement.classList.remove("bo-active");
      document.body.classList.remove("bo-active");
    };
  }, []);

  return children;
}
