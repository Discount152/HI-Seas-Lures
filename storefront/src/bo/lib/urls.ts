/**
 * URL helpers for backoffice.
 */
import { apiBaseUrl } from "@/bo/lib/api";

/** Base URL of this backoffice app. */
export function backofficeBaseUrl(): string {
  return process.env.NEXT_PUBLIC_BACKOFFICE_URL?.trim() || "/bo";
}

/** Base URL of the storefront (for BO “View on site” links). */
export function storefrontBaseUrl(): string {
  if (typeof window !== "undefined") {
    return window.location.origin;
  }
  return process.env.NEXT_PUBLIC_STOREFRONT_URL?.trim() || "http://localhost:3001";
}

/** Docs URL (e.g. Wiki.js). */
export function docsBaseUrl(): string {
  return process.env.NEXT_PUBLIC_DOCS_URL?.trim() || "http://localhost:3001";
}

/** Login page (NextAuth). */
export function loginUrl(nextPath?: string): string {
  const raw = nextPath?.trim();
  const path = raw ? (raw.startsWith("/") ? raw : `/bo/${raw}`) : "/bo/dashboard";
  const safePath = path === "/bo" || path.startsWith("/bo/") ? path : "/bo/dashboard";
  return `/bo/login?next=${encodeURIComponent(safePath)}`;
}

/** Sign out (NextAuth). */
export function logoutUrl(): string {
  return "/bo/logout";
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
