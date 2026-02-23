import { djangoBaseUrl, getCsrfToken } from "@/lib/django";

export type StorefrontCopyMap = Record<string, string>;

export async function getStorefrontCopy(params?: { area?: string }): Promise<{
  status: number;
  data: StorefrontCopyMap | null;
}> {
  const search = params?.area ? `?area=${encodeURIComponent(params.area)}` : "";
  const res = await fetch(`${djangoBaseUrl()}/bo/api/storefront-copy/${search}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: StorefrontCopyMap | null = null;
  try {
    data = (await res.json()) as StorefrontCopyMap;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function patchStorefrontCopy(payload: {
  key?: string;
  value?: string;
  updates?: Record<string, string>;
}): Promise<{ status: number; data: StorefrontCopyMap | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/storefront-copy/`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-CSRFToken": csrfToken ?? "",
    },
    body: JSON.stringify(payload),
  });
  let data: StorefrontCopyMap | null = null;
  try {
    data = (await res.json()) as StorefrontCopyMap;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}
