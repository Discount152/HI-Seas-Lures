import type { Context } from "hono";
import type { Env } from "../env";

/** Base URL of the API (origin or PUBLIC_API_URL). Used to build absolute URLs for images/files. */
export function getApiBase(c: Context<{ Bindings: Env }>): string {
  const env = c.env as { PUBLIC_API_URL?: string };
  if (env.PUBLIC_API_URL) return env.PUBLIC_API_URL.replace(/\/$/, "");
  return new URL(c.req.url).origin;
}

/** Resolve product image URL: R2 keys (bo/) become public API file URL; other values returned as-is. */
export function resolveProductImageUrl(
  apiBase: string,
  productId: number,
  imageId: number | undefined,
  raw: string | null | undefined
): string {
  if (!raw) return "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  if (raw.startsWith("bo/") && imageId != null) {
    return `${apiBase}/api/products/${productId}/images/${imageId}/file`;
  }
  return raw;
}
