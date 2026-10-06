"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";

const EASTER_COOKIE_NAME = "hi-seas-easter";

/**
 * When ?easter=1 is in the URL (e.g. from backoffice "View on site" in Easter tab),
 * sets the easter cookie and redirects to remove the param so the page loads with easter copy.
 */
export function EasterPreviewHandler() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (searchParams.get("easter") !== "1") return;

    // Set cookie (1 day) so server will fetch easter copy on reload
    document.cookie = `${EASTER_COOKIE_NAME}=1; path=/; max-age=86400; SameSite=Lax`;

    // Redirect to same path without ?easter=1 so page reloads with cookie
    const url = new URL(window.location.href);
    url.searchParams.delete("easter");
    const target = url.pathname + url.search || "/";
    window.location.replace(target);
  }, [searchParams]);

  return null;
}
