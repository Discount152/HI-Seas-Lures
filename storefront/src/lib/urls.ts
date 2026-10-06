/**
 * URL helpers for storefront.
 *
 * Browser requests go through the same-origin /p proxy so local/dev ports and
 * deployed storefront domains do not depend on API CORS allowlists. Server-side
 * code can still call the API worker directly via NEXT_PUBLIC_API_URL.
 */

/** Base URL for API requests. */
export function apiBaseUrl(): string {
  if (typeof window !== "undefined") return "/p";
  return process.env.NEXT_PUBLIC_API_URL?.trim() || process.env.API_PROXY_URL?.trim() || "http://localhost:8787";
}

/** Base URL of the back office (unified under `/bo` on the storefront app). */
export function backofficeBaseUrl(): string {
  return process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "/bo";
}

/**
 * Rewrite an absolute API/media URL so browsers load it through `/p`.
 */
export function proxyImageUrl(raw: string): string {
  if (!raw) return raw;
  try {
    const u = new URL(raw);
    return `/p${u.pathname}${u.search}`;
  } catch {
    return raw;
  }
}

/**
 * Resolve a media/image URL.
 * Absolute URLs are routed through the `/p` proxy for mobile reliability.
 * Relative paths are prepended with the API base URL (or media URL).
 */
export function mediaUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return proxyImageUrl(path);
  const base = (
    process.env.NEXT_PUBLIC_MEDIA_URL?.trim() ||
    apiBaseUrl()
  ).replace(/\/$/, "");
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
}
