import { apiGet, apiPostFormData, apiDelete, apiPatch } from "@/bo/lib/api";

export type SiteImageSlot = {
  key: string;
  label: string;
  description: string;
  url: string | null;
  object_position: string;
};

export async function getSiteImagesList(): Promise<{ status: number; data: { slots: SiteImageSlot[] } | null }> {
  const { status, data } = await apiGet<{ slots: SiteImageSlot[] }>("/bo/api/site-images");
  return { status, data };
}

export async function uploadSiteImage(
  slot: string,
  file: File
): Promise<{ status: number; data: { slot: string; url: string } | { detail?: string; code?: string } | null }> {
  const form = new FormData();
  form.append("file", file);
  const { status, data } = await apiPostFormData<{ slot: string; url: string } | { detail?: string; code?: string }>(
    `/bo/api/site-images/${encodeURIComponent(slot)}`,
    form
  );
  return { status, data };
}

export async function deleteSiteImage(slot: string): Promise<{ status: number }> {
  const { status } = await apiDelete(`/bo/api/site-images/${encodeURIComponent(slot)}`);
  return { status };
}

export async function patchSiteImagePosition(
  slot: string,
  object_position: string
): Promise<{ status: number; data: { slot: string; object_position: string } | { detail?: string; code?: string } | null }> {
  const { status, data } = await apiPatch<{ slot: string; object_position: string } | { detail?: string; code?: string }>(
    `/bo/api/site-images/${encodeURIComponent(slot)}`,
    { object_position }
  );
  return { status, data };
}
