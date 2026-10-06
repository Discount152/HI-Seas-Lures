import { apiGet, apiPatch } from "@/bo/lib/api";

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

// Easter copy (superuser only)
export async function getEasterCopy(params?: { area?: string }): Promise<{
  status: number;
  data: StorefrontCopyMap | null;
}> {
  const search = params?.area ? `?area=${encodeURIComponent(params.area)}` : "";
  const { status, data } = await apiGet<StorefrontCopyMap>(`/bo/api/easter-copy${search}`);
  return { status, data };
}

export async function patchEasterCopy(payload: { updates: Record<string, string> }): Promise<{
  status: number;
  data: StorefrontCopyMap | null;
}> {
  const { status, data } = await apiPatch<StorefrontCopyMap>("/bo/api/easter-copy", payload);
  return { status, data };
}

export type EasterSplashData = {
  message: string;
  imageUrl: string | null;
  duration_seconds: number;
};

export async function getEasterSplash(): Promise<{ status: number; data: EasterSplashData | null }> {
  const { status, data } = await apiGet<EasterSplashData>("/bo/api/easter-splash");
  return { status, data };
}

export async function patchEasterSplash(payload: {
  message?: string;
  duration_seconds?: number;
}): Promise<{ status: number; data: EasterSplashData | null }> {
  const { status, data } = await apiPatch<EasterSplashData>("/bo/api/easter-splash", payload);
  return { status, data };
}
