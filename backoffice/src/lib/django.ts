export function djangoBaseUrl(): string {
  return process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() || "http://localhost:8000";
}

/** Base URL of this backoffice app (for redirect after Django login). */
export function backofficeBaseUrl(): string {
  return process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "http://localhost:3000";
}

/**
 * Base URL of the storefront (for "View on storefront" links).
 */
export function storefrontBaseUrl(): string {
  return process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim() || "http://localhost:3001";
}

/**
 * Django login URL with optional next path so staff land back in the back office after login.
 * @param nextPath - Back office path after login (e.g. "/dashboard", "/orders"). Defaults to "/dashboard".
 */
export function djangoLoginUrl(nextPath?: string): string {
  const base = backofficeBaseUrl().replace(/\/$/, "");
  const path = nextPath && nextPath.trim() ? (nextPath.startsWith("/") ? nextPath : `/${nextPath}`) : "/dashboard";
  const nextUrl = `${base}${path}`;
  return `${djangoBaseUrl()}/accounts/login/?next=${encodeURIComponent(nextUrl)}`;
}

/**
 * Resolve a media/image URL from Django. If the path is relative (e.g. /media/...),
 * prepend the Django base URL so images load when the backoffice is on a different origin.
 */
export function djangoMediaUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = djangoBaseUrl().replace(/\/$/, "");
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
}

export function docsBaseUrl(): string {
  return process.env.NEXT_PUBLIC_DOCS_URL?.trim() || "http://localhost:3001";
}

/**
 * Get CSRF token from cookies.
 * Django sets this cookie when CSRF_COOKIE_HTTPONLY = False.
 * Returns null if token is not found (should not happen if user is authenticated).
 */
export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/csrftoken=([^;]+)/);
  return match ? match[1] : null;
}
