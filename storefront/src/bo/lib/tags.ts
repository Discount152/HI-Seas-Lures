/**
 * Product tags API client (shop filter tags).
 */
import { apiGet, apiPost, apiPatch, apiDelete } from "@/bo/lib/api";

export type ProductTagCategory =
  | "water_type"
  | "species"
  | "depth_current"
  | "color";

export type ProductTagItem = {
  id: number;
  name: string;
  slug: string;
  category: ProductTagCategory;
  created_at: string;
  product_count?: number;
};

export type TagsListResponse = {
  results: ProductTagItem[];
  count: number;
};

export type TagCreatePayload = {
  name: string;
  category: ProductTagCategory;
  slug?: string;
};

export type TagUpdatePayload = {
  name?: string;
  slug?: string;
  category?: ProductTagCategory;
};

export async function listTags(params?: {
  category?: ProductTagCategory;
}): Promise<{ status: number; data: TagsListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params?.category) searchParams.set("category", params.category);
  const qs = searchParams.toString();
  const path = qs ? `/bo/api/tags/?${qs}` : "/bo/api/tags/";
  const { status, data } = await apiGet<TagsListResponse>(path);
  return { status, data };
}

export async function createTag(
  payload: TagCreatePayload
): Promise<{ status: number; data: ProductTagItem | null; errorBody?: { detail?: string; code?: string } }> {
  const { status, data } = await apiPost<ProductTagItem | { detail?: string; code?: string }>(
    "/bo/api/tags/",
    payload
  );
  const ok = status >= 200 && status < 300;
  return {
    status,
    data: ok ? (data as ProductTagItem) : null,
    errorBody: !ok ? (data as { detail?: string; code?: string }) : undefined,
  };
}

export async function patchTag(
  tagId: number,
  payload: TagUpdatePayload
): Promise<{ status: number; data: ProductTagItem | null; errorBody?: { detail?: string; code?: string } }> {
  const { status, data } = await apiPatch<ProductTagItem | { detail?: string; code?: string }>(
    `/bo/api/tags/${tagId}/`,
    payload
  );
  const ok = status >= 200 && status < 300;
  return {
    status,
    data: ok ? (data as ProductTagItem) : null,
    errorBody: !ok ? (data as { detail?: string; code?: string }) : undefined,
  };
}

export async function deleteTag(
  tagId: number
): Promise<{ status: number; errorBody?: { detail?: string; code?: string } }> {
  const { status, data } = await apiDelete(`/bo/api/tags/${tagId}/`);
  return {
    status,
    errorBody: status >= 400 ? (data as { detail?: string; code?: string }) : undefined,
  };
}

export const CATEGORY_LABELS: Record<ProductTagCategory, string> = {
  water_type: "Water Type",
  species: "Species",
  depth_current: "Depth & Current",
  color: "Color",
};
