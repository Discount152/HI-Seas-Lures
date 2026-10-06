"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";

const EASTER_COOKIE_NAME = "hi-seas-easter";

/** Clears hi-seas-easter cookie when user navigates away from Home and refreshes so the page loads with default copy. */
export function EasterCookieClearer() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (pathname !== "/") {
      const hadEaster = document.cookie.includes("hi-seas-easter=1");
      document.cookie = `${EASTER_COOKIE_NAME}=; path=/; max-age=0`;
      if (hadEaster) {
        router.refresh();
      }
    }
  }, [pathname, router]);

  return null;
}
