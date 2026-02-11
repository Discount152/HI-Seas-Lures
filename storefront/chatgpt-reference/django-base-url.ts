/**
 * storefront/src/lib/django.ts — base URL and media URL
 * Used by api.ts and components for Django backend
 */

export function djangoBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_DJANGO_BASE_URL?.trim() || "http://localhost:8000"
  );
}

export function djangoMediaUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = djangoBaseUrl().replace(/\/$/, "");
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
}

export function getCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/csrftoken=([^;]+)/);
  return match ? match[1] : null;
}
