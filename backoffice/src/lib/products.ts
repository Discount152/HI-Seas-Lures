/**
 * Products CRUD API client. All writes require CSRF (X-CSRFToken from cookie).
 */
import { djangoBaseUrl, getCsrfToken } from "@/lib/django";

// ---------------------------------------------------------------------------
// Types (match Django API contract)
// ---------------------------------------------------------------------------

export type ProductListItem = {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  is_active: boolean;
  is_archived: boolean;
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
  page?: number;
  page_size?: number;
  ordering?: string;
  date_from?: string;
  date_to?: string;
  range?: string;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function csrfHeaders(): Record<string, string> {
  const token = getCsrfToken();
  return {
    Accept: "application/json",
    ...(token ? { "X-CSRFToken": token } : {}),
  };
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

export async function listProducts(
  params: ListProductsParams = {}
): Promise<{ status: number; data: ProductsListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.q) searchParams.set("q", params.q);
  if (params.is_active !== undefined) searchParams.set("is_active", params.is_active);
  if (params.is_published !== undefined) searchParams.set("is_published", params.is_published);
  if (params.archived !== undefined) searchParams.set("archived", params.archived);
  if (params.tag) searchParams.set("tag", params.tag);
  if (params.page !== undefined) searchParams.set("page", String(params.page));
  if (params.page_size !== undefined) searchParams.set("page_size", String(params.page_size));
  if (params.ordering) searchParams.set("ordering", params.ordering);
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);
  if (params.range) searchParams.set("range", params.range);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: ProductsListResponse | null = null;
  try {
    data = (await res.json()) as ProductsListResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function createProduct(
  payload: ProductWritePayload & { name: string; price_cents: number }
): Promise<{ status: number; data: ProductDetail | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...csrfHeaders(),
    },
    body: JSON.stringify(payload),
  });

  let data: ProductDetail | null = null;
  try {
    data = (await res.json()) as ProductDetail;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function getProductDetail(
  productId: number
): Promise<{ status: number; data: ProductDetail | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/${productId}/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: ProductDetail | null = null;
  try {
    data = (await res.json()) as ProductDetail;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function patchProduct(
  productId: number,
  patch: ProductWritePayload
): Promise<{ status: number; data: ProductDetail | null; errorBody?: { error?: string; detail?: string } }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/${productId}/`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...csrfHeaders(),
    },
    body: JSON.stringify(patch),
  });

  let data: ProductDetail | null = null;
  let errorBody: { error?: string; detail?: string } | undefined;
  try {
    const json = await res.json();
    if (res.ok) {
      data = json as ProductDetail;
    } else {
      errorBody = json as { error?: string; detail?: string };
    }
  } catch {
    data = null;
  }
  return { status: res.status, data, errorBody };
}

export async function archiveProduct(
  productId: number
): Promise<{ status: number; data: ProductDetail | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/${productId}/archive/`, {
    method: "POST",
    credentials: "include",
    headers: csrfHeaders(),
  });

  let data: ProductDetail | null = null;
  try {
    data = (await res.json()) as ProductDetail;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function unarchiveProduct(
  productId: number
): Promise<{ status: number; data: ProductDetail | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/${productId}/unarchive/`, {
    method: "POST",
    credentials: "include",
    headers: csrfHeaders(),
  });

  let data: ProductDetail | null = null;
  try {
    data = (await res.json()) as ProductDetail;
  } catch {
    data = null;
  }
  return { status: res.status, data };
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

  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/${productId}/images/`, {
    method: "POST",
    credentials: "include",
    headers: csrfHeaders(),
    body: form,
  });

  let data: { images: ProductDetailImage[]; primary_image_url: string } | null = null;
  let errorDetail: string | undefined;
  try {
    const json = (await res.json()) as
      | { images: ProductDetailImage[]; primary_image_url: string }
      | { detail?: string; code?: string };
    if ("detail" in json && typeof json.detail === "string") {
      errorDetail = json.detail;
    } else if ("images" in json) {
      data = json as { images: ProductDetailImage[]; primary_image_url: string };
    }
  } catch {
    data = null;
  }
  return { status: res.status, data, errorDetail };
}

export async function patchProductImage(
  productId: number,
  imageId: number,
  patch: { sort_order?: number; is_primary?: boolean }
): Promise<{ status: number; data: ProductDetailImage | null }> {
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/products/${productId}/images/${imageId}/`,
    {
      method: "PATCH",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...csrfHeaders(),
      },
      body: JSON.stringify(patch),
    }
  );

  let data: ProductDetailImage | null = null;
  try {
    data = (await res.json()) as ProductDetailImage;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function deleteProductImage(
  productId: number,
  imageId: number
): Promise<{ status: number }> {
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/products/${productId}/images/${imageId}/`,
    {
      method: "DELETE",
      credentials: "include",
      headers: csrfHeaders(),
    }
  );
  return { status: res.status };
}

export async function downloadProductsExportCsv(params: {
  q?: string;
  is_active?: string;
  is_published?: string;
  archived?: string;
  ordering?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.is_active) sp.set("is_active", params.is_active);
  if (params.is_published) sp.set("is_published", params.is_published);
  if (params.archived) sp.set("archived", params.archived);
  if (params.ordering) sp.set("ordering", params.ordering);

  try {
    const res = await fetch(
      `${djangoBaseUrl()}/bo/api/products/export.csv?${sp.toString()}`,
      { method: "GET", credentials: "include", headers: { Accept: "text/csv" } },
    );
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
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/bulk/`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...csrfHeaders(),
    },
    body: JSON.stringify({ product_ids: productIds, action }),
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data };
}
