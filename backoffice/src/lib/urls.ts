/**
 * URL helpers for backoffice.
 */
import { apiBaseUrl } from "@/lib/api";

/** Base URL of this backoffice app. */
export function backofficeBaseUrl(): string {
  return process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "http://localhost:3000";
}

/** Base URL of the storefront. */
export function storefrontBaseUrl(): string {
  return process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim() || "http://localhost:3001";
}

/** Docs URL (e.g. Wiki.js). */
export function docsBaseUrl(): string {
  return process.env.NEXT_PUBLIC_DOCS_URL?.trim() || "http://localhost:3001";
}

/** Login page (NextAuth). */
export function loginUrl(nextPath?: string): string {
  const path = nextPath?.trim() ? (nextPath.startsWith("/") ? nextPath : `/${nextPath}`) : "/dashboard";
  return `/login${path ? `?next=${encodeURIComponent(path)}` : ""}`;
}

/** Sign out (NextAuth). */
export function logoutUrl(): string {
  return "/api/auth/signout";
}

/** Admin URL if configured. Empty when not set. */
export function adminUrl(): string {
  return process.env.NEXT_PUBLIC_ADMIN_URL?.trim() || "";
}

/**
 * Resolve a media/image URL. Relative paths use API base URL.
 */
export function mediaUrl(path: string | null | undefined): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  const base = apiBaseUrl().replace(/\/$/, "");
  return path.startsWith("/") ? `${base}${path}` : `${base}/${path}`;
}
