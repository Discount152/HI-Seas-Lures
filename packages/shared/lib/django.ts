/**
 * Django connection helpers shared between storefront and backoffice.
 */

export function djangoBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() || "http://localhost:8000"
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

/** Base URL of backoffice app (for redirect after Django login). */
export function backofficeBaseUrl(): string {
  return process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "http://localhost:3000";
}

/** Django login URL with next=/dashboard so staff land on backoffice dashboard after login. */
export function djangoLoginUrl(): string {
  const nextUrl = `${backofficeBaseUrl().replace(/\/$/, "")}/dashboard`;
  return `${djangoBaseUrl()}/accounts/login/?next=${encodeURIComponent(nextUrl)}`;
}
