/**
 * URL helpers for storefront. Workers API only.
 * When NEXT_PUBLIC_API_URL is set, fetches directly. Otherwise uses /p proxy.
 */

/** Base URL for API requests. Use /p proxy when no explicit URL (avoids CORS). */
export function apiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL?.trim() || "/p";
}

/** Base URL of the backoffice app (for "Go to Back Office" link). */
export function backofficeBaseUrl(): string {
  return process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "https://hi-seas-backoffice.bronsonmurray0.workers.dev";
}

/**
 * Resolve a media/image URL.
 * If path is already absolute, return as-is. Otherwise prepend API base URL.
 */
export function mediaUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = (
    process.env.NEXT_PUBLIC_MEDIA_URL?.trim() ||
    apiBaseUrl()
  ).replace(/\/$/, "");
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
}
