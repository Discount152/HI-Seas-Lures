/**
 * Product tags API client (shop filter tags).
 * Writes require CSRF (X-CSRFToken from cookie).
 */
import { djangoBaseUrl, getCsrfToken } from "@/lib/django";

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

function csrfHeaders(): Record<string, string> {
  const token = getCsrfToken();
  return {
    Accept: "application/json",
    ...(token ? { "X-CSRFToken": token } : {}),
  };
}

export async function listTags(params?: {
  category?: ProductTagCategory;
}): Promise<{ status: number; data: TagsListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params?.category) searchParams.set("category", params.category);

  const url =
    searchParams.toString() === ""
      ? `${djangoBaseUrl()}/bo/api/tags/`
      : `${djangoBaseUrl()}/bo/api/tags/?${searchParams.toString()}`;
  const res = await fetch(url, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: TagsListResponse | null = null;
  try {
    data = (await res.json()) as TagsListResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function createTag(
  payload: TagCreatePayload
): Promise<{ status: number; data: ProductTagItem | null; errorBody?: { detail?: string; code?: string } }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/tags/`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...csrfHeaders(),
    },
    body: JSON.stringify(payload),
  });

  let data: ProductTagItem | null = null;
  let errorBody: { detail?: string; code?: string } | undefined;
  try {
    const json = await res.json();
    if (res.ok) data = json as ProductTagItem;
    else errorBody = json as { detail?: string; code?: string };
  } catch {
    data = null;
  }
  return { status: res.status, data, errorBody };
}

export async function patchTag(
  tagId: number,
  payload: TagUpdatePayload
): Promise<{ status: number; data: ProductTagItem | null; errorBody?: { detail?: string; code?: string } }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/tags/${tagId}/`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...csrfHeaders(),
    },
    body: JSON.stringify(payload),
  });

  let data: ProductTagItem | null = null;
  let errorBody: { detail?: string; code?: string } | undefined;
  try {
    const json = await res.json();
    if (res.ok) data = json as ProductTagItem;
    else errorBody = json as { detail?: string; code?: string };
  } catch {
    data = null;
  }
  return { status: res.status, data, errorBody };
}

export async function deleteTag(
  tagId: number
): Promise<{ status: number; errorBody?: { detail?: string; code?: string } }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/tags/${tagId}/`, {
    method: "DELETE",
    credentials: "include",
    headers: csrfHeaders(),
  });

  let errorBody: { detail?: string; code?: string } | undefined;
  if (!res.ok) {
    try {
      errorBody = (await res.json()) as { detail?: string; code?: string };
    } catch {
      errorBody = undefined;
    }
  }
  return { status: res.status, errorBody };
}

export const CATEGORY_LABELS: Record<ProductTagCategory, string> = {
  water_type: "Water Type",
  species: "Species",
  depth_current: "Depth & Current",
  color: "Color",
};
