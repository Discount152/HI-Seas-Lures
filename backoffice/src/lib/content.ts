import { apiGet, apiPatch } from "@/lib/api";

export type StorefrontCopyMap = Record<string, string>;

export async function getStorefrontCopy(params?: { area?: string }): Promise<{
  status: number;
  data: StorefrontCopyMap | null;
}> {
  const search = params?.area ? `?area=${encodeURIComponent(params.area)}` : "";
  const { status, data } = await apiGet<StorefrontCopyMap>(`/bo/api/storefront-copy${search}`);
  return { status, data };
}

export async function patchStorefrontCopy(payload: {
  key?: string;
  value?: string;
  updates?: Record<string, string>;
}): Promise<{ status: number; data: StorefrontCopyMap | null }> {
  const { status, data } = await apiPatch<StorefrontCopyMap>("/bo/api/storefront-copy/", payload);
  return { status, data };
}
