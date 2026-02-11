/**
 * storefront/src/lib/api.ts — relevant parts for ChatGPT
 * Caching, headers, errors, base URL, fetchHome
 *
 * Full file: storefront/src/lib/api.ts
 * Base URL comes from: storefront/src/lib/django.ts
 */

// ---------------------------------------------------------------------------
// Base URL (from django.ts)
// ---------------------------------------------------------------------------
// djangoBaseUrl() returns process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() || "http://localhost:8000"
// Used by all fetch calls — no cache options in fetch(); Next.js may cache at router/page level

import { djangoBaseUrl, getCsrfToken } from "./django";

// ---------------------------------------------------------------------------
// Headers helper
// ---------------------------------------------------------------------------
function headers(extra?: Record<string, string>): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...extra,
  };
  const csrf = getCsrfToken();
  if (csrf) h["X-CSRFToken"] = csrf;
  return h;
}

// ---------------------------------------------------------------------------
// get<T> — main GET helper (no explicit cache/cache-Control)
// ---------------------------------------------------------------------------
async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${djangoBaseUrl()}${path}`, {
    credentials: "include",
    headers: headers(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// fetchHome implementation
// ---------------------------------------------------------------------------
export const fetchHome = () => get<HomeData>("/api/home/");

// HomeData type (for reference)
export type HomeData = {
  featured: Product[];
  limited_drop_product: Product | null;
  shapes: Shape[];
  free_shipping_threshold_cents: number;
  free_shipping_threshold_formatted: string | null;
  show_limited_drop: boolean;
};
