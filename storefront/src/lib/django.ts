/**
 * Django connection helpers shared between storefront and (potentially) backoffice.
 */

export function djangoBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() || "http://localhost:8000"
  );
}

/** Base URL of the backoffice app (for "Go to Back Office" link). Set NEXT_PUBLIC_BACKOFFICE_URL in production. */
export function backofficeBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "http://localhost:3000"
  );
}

/**
 * Resolve a media/image URL from Django.
 * If the path is relative (e.g. /media/...), prepend the Django base URL.
 */
export function djangoMediaUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = djangoBaseUrl().replace(/\/$/, "");
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
}

/**
 * Get CSRF token from cookies.
 * Django sets this cookie when CSRF_COOKIE_HTTPONLY = False.
 */
export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/csrftoken=([^;]+)/);
  return match ? match[1] : null;
}
