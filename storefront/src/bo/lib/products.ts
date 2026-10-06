/**
 * Products CRUD API client. Uses Workers API with JWT.
 */
import { apiGet, apiGetWithParams, apiGetBlob, apiPatch, apiPost, apiPostFormData, apiDelete } from "@/bo/lib/api";

// ---------------------------------------------------------------------------
// Types (match Workers API contract)
// ---------------------------------------------------------------------------

export type ProductListItem = {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  is_active: boolean;
  is_archived: boolean;
  marked_for_deletion?: boolean;
  is_published: boolean;
  is_limited_drop: boolean;
  limited_drop_released_at?: string | null;
  sku: string;
  weight_grams: number;
  vat_rate: number;
  updated_at: string;
  primary_image_url: string;
  units_sold?: number;
  revenue_cents?: number;
};

export type ProductDetailImage = {
  id: number;
  url: string;
  alt_text: string;
  sort_order: number;
  is_primary: boolean;
};

export type ProductDetail = {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  is_active: boolean;
  is_archived: boolean;
  marked_for_deletion?: boolean;
  is_published: boolean;
  is_limited_drop: boolean;
  limited_drop_released_at?: string | null;
  sku: string;
  weight_grams: number;
  vat_rate: number;
  created_at: string;
  updated_at: string;
  primary_image_url: string;
  images: ProductDetailImage[];
  tags: Array<{ id: number; name: string; slug: string; category: string }>;
};

export type ProductWritePayload = {
  name?: string;
  slug?: string;
  description?: string;
  price_cents?: number;
  is_active?: boolean;
  is_published?: boolean;
  is_limited_drop?: boolean;
  sku?: string | null;
  weight_grams?: number;
  vat_rate?: number;
  initial_stock_quantity?: number;
  tag_ids?: number[];
};

export type ProductsListResponse = {
  results: ProductListItem[];
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
  has_next: boolean;
  has_previous: boolean;
  next: number | null;
  previous: number | null;
};

export type ListProductsParams = {
  q?: string;
  is_active?: string;
  is_published?: string;
  archived?: string;
  tag?: string;
  category_slug?: string;
  page?: number;
  page_size?: number;
  ordering?: string;
  date_from?: string;
  date_to?: string;
  range?: string;
};

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

export async function listProducts(
  params: ListProductsParams = {}
): Promise<{ status: number; data: ProductsListResponse | null }> {
  const { status, data } = await apiGetWithParams<ProductsListResponse | { error?: string }>(
    "/bo/api/products",
    {
      q: params.q,
      is_active: params.is_active,
      is_published: params.is_published,
      archived: params.archived,
      tag: params.tag,
      category_slug: params.category_slug,
      page: params.page,
      page_size: params.page_size,
      ordering: params.ordering,
      date_from: params.date_from,
      date_to: params.date_to,
      range: params.range,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductsListResponse };
}

export async function createProduct(
  payload: ProductWritePayload & { name: string; price_cents: number }
): Promise<{ status: number; data: ProductDetail | null }> {
  const { status, data } = await apiPost<ProductDetail | { error?: string }>(
    "/bo/api/products/",
    payload
  );
  if ((status !== 200 && status !== 201) || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductDetail };
}

export async function getProductDetail(
  productId: number
): Promise<{ status: number; data: ProductDetail | null }> {
  const { status, data } = await apiGet<ProductDetail | { error?: string }>(
    `/bo/api/products/${productId}`
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductDetail };
}

export async function patchProduct(
  productId: number,
  patch: ProductWritePayload
): Promise<{ status: number; data: ProductDetail | null; errorBody?: { error?: string; detail?: string } }> {
  const { status, data } = await apiPatch<ProductDetail | { error?: string }>(
    `/bo/api/products/${productId}`,
    patch
  );
  if (status !== 200 || !data || "error" in data) {
    return { status, data: null, errorBody: data && "error" in data ? { error: data.error } : undefined };
  }
  return { status, data: data as ProductDetail };
}

export async function archiveProduct(
  productId: number
): Promise<{ status: number; data: ProductDetail | null }> {
  const { status, data } = await apiPost<ProductDetail | { error?: string }>(
    `/bo/api/products/${productId}/archive`
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductDetail };
}

export async function unarchiveProduct(
  productId: number
): Promise<{ status: number; data: ProductDetail | null }> {
  const { status, data } = await apiPost<ProductDetail | { error?: string }>(
    `/bo/api/products/${productId}/unarchive`
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductDetail };
}

export async function uploadProductImages(
  productId: number,
  files: File[]
): Promise<{
  status: number;
  data: { images: ProductDetailImage[]; primary_image_url: string } | null;
  errorDetail?: string;
}> {
  const form = new FormData();
  files.forEach((f) => form.append("files", f));

  const { status, data } = await apiPostFormData<{ images: ProductDetailImage[]; primary_image_url: string } | { detail?: string; code?: string }>(
    `/bo/api/products/${productId}/images`,
    form
  );
  const errorDetail = data && "detail" in data && typeof data.detail === "string" ? data.detail : undefined;
  const imagesData = data && "images" in data ? (data as { images: ProductDetailImage[]; primary_image_url: string }) : null;
  return { status, data: imagesData, errorDetail };
}

export async function patchProductImage(
  productId: number,
  imageId: number,
  patch: { sort_order?: number; is_primary?: boolean; alt_text?: string }
): Promise<{ status: number; data: ProductDetailImage | null }> {
  const { status, data } = await apiPatch<ProductDetailImage>(
    `/bo/api/products/${productId}/images/${imageId}`,
    patch
  );
  return { status, data };
}

export async function deleteProductImage(
  productId: number,
  imageId: number
): Promise<{ status: number }> {
  const { status } = await apiDelete(`/bo/api/products/${productId}/images/${imageId}`);
  return { status };
}

export async function downloadProductsExportCsv(params: {
  q?: string;
  is_active?: string;
  is_published?: string;
  archived?: string;
  ordering?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await apiGetBlob("/bo/api/products/export.csv", {
      q: params.q,
      is_active: params.is_active,
      is_published: params.is_published,
      archived: params.archived,
      ordering: params.ordering,
    });
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "products_export.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch {
    return { ok: false, error: "Network error" };
  }
}

export type BulkAction = "publish" | "unpublish" | "archive";

export async function productsBulkAction(
  productIds: number[],
  action: BulkAction,
): Promise<{ status: number; data: { updated: number; skipped: number; errors: string[] } | null }> {
  const { status, data } = await apiPost<{ updated: number; skipped: number; errors: string[] } | { error?: string }>(
    "/bo/api/products/bulk",
    { product_ids: productIds, action }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as { updated: number; skipped: number; errors: string[] } };
}
