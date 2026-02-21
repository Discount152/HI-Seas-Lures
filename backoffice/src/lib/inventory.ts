import { djangoBaseUrl, getCsrfToken } from "@/lib/django";

// =====================================================
// TYPES
// =====================================================

export type MovementType =
  | "adjustment"
  | "sale"
  | "cycle_count"
  | "receipt"
  | "return"
  | "transfer"
  | "damage";

export type InventoryLookupResponse = {
  product: {
    id: number;
    name: string;
    slug: string;
    sku: string | null;
    price_cents: number;
    is_active: boolean;
  };
  stock_level: {
    quantity: number;
    available_quantity: number;
    reserved_quantity: number;
    reorder_point: number | null;
    reorder_quantity: number | null;
    last_movement_at: string | null;
    location_id: string;
  };
  location_id: string;
};

export type StockLevelItem = {
  id: number;
  product: {
    id: number;
    name: string;
    slug: string;
    sku: string | null;
    is_active: boolean;
  };
  location_id: string;
  quantity: number;
  available_quantity: number;
  reserved_quantity: number;
  reorder_point: number | null;
  reorder_quantity: number | null;
  last_movement_at: string | null;
  is_low_stock: boolean;
};

export type StockLevelsListResponse = {
  results: StockLevelItem[];
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
  has_next: boolean;
  has_previous: boolean;
  next: number | null;
  previous: number | null;
};

export type StockMovementItem = {
  movement_id: string;
  product: {
    id: number;
    name: string;
    sku: string | null;
  };
  movement_type: MovementType;
  quantity_delta: number;
  quantity_before: number;
  quantity_after: number;
  location_id: string;
  reference_type: string | null;
  reference_id: string | null;
  user: {
    id: number;
    email: string;
  } | null;
  notes: string;
  created_at: string;
};

export type StockMovementsListResponse = {
  results: StockMovementItem[];
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
  has_next: boolean;
  has_previous: boolean;
  next: number | null;
  previous: number | null;
};

export type StockMovementDetailResponse = {
  movement_id: string;
  product: {
    id: number;
    name: string;
    sku: string | null;
  };
  movement_type: MovementType;
  quantity_delta: number;
  quantity_before: number;
  quantity_after: number;
  location_id: string;
  reference_type: string | null;
  reference_id: string | null;
  user: {
    id: number;
    email: string;
  } | null;
  notes: string;
  created_at: string;
  stock_level: {
    id: number;
    quantity: number;
    location_id: string;
  } | null;
};

export type CreateStockMovementRequest = {
  sku?: string;
  product_id?: number;
  movement_type: MovementType;
  quantity_delta?: number;
  counted_quantity?: number;
  location_id?: string;
  reference_type?: string;
  reference_id?: string;
  notes?: string;
  movement_id?: string;
};

export type CreateStockMovementResponse = {
  movement: {
    movement_id: string;
    product_id: number;
    movement_type: MovementType;
    quantity_delta: number;
    quantity_before: number;
    quantity_after: number;
    reference_type: string | null;
    reference_id: string | null;
    user_id: number | null;
    notes: string;
    created_at: string;
    location_id: string;
  };
  stock_level: {
    quantity: number;
    available_quantity: number;
    reserved_quantity: number;
    last_movement_at: string | null;
    location_id: string;
  };
  code?: "idempotent_replay";
};

export type RecentMovementSummary = {
  movement_id: string;
  product_name: string;
  product_sku: string | null;
  movement_type: MovementType;
  quantity_delta: number;
  created_at: string;
  user_name: string | null;
};

export type InventorySummaryResponse = {
  location_id: string;
  total_skus: number;
  inventory_value_cents: number;
  low_stock_count: number;
  negative_stock_count: number;
  movements_last_24h: number;
  movements_by_type: Record<string, number>;
  top_moved_products: Array<{
    product_id: number;
    product_name: string;
    product_sku: string | null;
    movement_count: number;
  }>;
  recent_movements: RecentMovementSummary[];
};

// =====================================================
// SKU PARSER (for QR / USB scanner input)
// Order: URL (/q/<sku> or ?sku=), then MB|SKU, then plain SKU.
// =====================================================

export function parseSkuFromScan(raw: string): string | null {
  const s = raw.trim();
  if (!s) return null;
  // URL: .../q/<sku> or ...?sku=...
  const qMatch = s.match(/\/q\/([^/?#]+)/);
  if (qMatch) return qMatch[1].trim();
  const paramMatch = s.match(/[?&]sku=([^&]+)/);
  if (paramMatch) return decodeURIComponent(paramMatch[1].trim());
  // MB|SKU
  if (s.toUpperCase().startsWith("MB|")) return s.slice(3).trim();
  // Plain SKU
  return s;
}

// =====================================================
// API FUNCTIONS
// =====================================================

export async function inventoryLookup(params: {
  sku?: string;
  product_id?: number;
  location_id?: string;
}): Promise<{ status: number; data: InventoryLookupResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.sku) searchParams.set("sku", params.sku);
  if (params.product_id) searchParams.set("product_id", params.product_id.toString());
  if (params.location_id) searchParams.set("location_id", params.location_id);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/inventory/lookup/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: InventoryLookupResponse | null = null;
  try {
    data = (await res.json()) as InventoryLookupResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function getInventoryLevels(params: {
  q?: string;
  location_id?: string;
  is_active?: boolean;
  low_stock?: boolean;
  negative?: boolean;
  page?: number;
  ordering?: string;
}): Promise<{ status: number; data: StockLevelsListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.q) searchParams.set("q", params.q);
  if (params.location_id) searchParams.set("location_id", params.location_id);
  if (params.is_active !== undefined) searchParams.set("is_active", params.is_active.toString());
  if (params.low_stock) searchParams.set("low_stock", "1");
  if (params.negative) searchParams.set("negative", "1");
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.ordering) searchParams.set("ordering", params.ordering);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/inventory/levels/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: StockLevelsListResponse | null = null;
  try {
    data = (await res.json()) as StockLevelsListResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function getInventoryMovements(params: {
  product_id?: number;
  sku?: string;
  movement_type?: MovementType;
  location_id?: string;
  reference_type?: string;
  reference_id?: string;
  date_from?: string;
  date_to?: string;
  user_id?: number;
  page?: number;
  ordering?: string;
}): Promise<{ status: number; data: StockMovementsListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.product_id) searchParams.set("product_id", params.product_id.toString());
  if (params.sku) searchParams.set("sku", params.sku);
  if (params.movement_type) searchParams.set("movement_type", params.movement_type);
  if (params.location_id) searchParams.set("location_id", params.location_id);
  if (params.reference_type) searchParams.set("reference_type", params.reference_type);
  if (params.reference_id) searchParams.set("reference_id", params.reference_id);
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);
  if (params.user_id) searchParams.set("user_id", params.user_id.toString());
  if (params.page) searchParams.set("page", params.page.toString());
  if (params.ordering) searchParams.set("ordering", params.ordering);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/inventory/movements/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: StockMovementsListResponse | null = null;
  try {
    data = (await res.json()) as StockMovementsListResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function getInventoryMovementDetail(
  movementId: string
): Promise<{ status: number; data: StockMovementDetailResponse | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/inventory/movements/${movementId}/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: StockMovementDetailResponse | null = null;
  try {
    data = (await res.json()) as StockMovementDetailResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function createStockMovement(
  request: CreateStockMovementRequest
): Promise<{ status: number; data: CreateStockMovementResponse | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/inventory/movements/`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(csrfToken && { "X-CSRFToken": csrfToken }),
    },
    body: JSON.stringify(request),
  });

  let data: CreateStockMovementResponse | null = null;
  try {
    data = (await res.json()) as CreateStockMovementResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function getInventorySummary(params: {
  location_id?: string;
}): Promise<{ status: number; data: InventorySummaryResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.location_id) searchParams.set("location_id", params.location_id);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/inventory/summary/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: InventorySummaryResponse | null = null;
  try {
    data = (await res.json()) as InventorySummaryResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

/**
 * Build URL for the labels PDF endpoint (for use in new tab or iframe).
 * Or use downloadInventoryLabelsPdf() to fetch with credentials and trigger download.
 */
export function getInventoryLabelsPdfUrl(params: {
  product_ids?: number[];
  low_stock?: boolean;
  location_id?: string;
}): string {
  const searchParams = new URLSearchParams();
  if (params.product_ids?.length) searchParams.set("product_ids", params.product_ids.join(","));
  if (params.low_stock) searchParams.set("low_stock", "1");
  if (params.location_id) searchParams.set("location_id", params.location_id);
  return `${djangoBaseUrl()}/bo/api/inventory/labels.pdf?${searchParams.toString()}`;
}

/**
 * Download labels PDF (fetches with credentials, then triggers browser download).
 */
export async function downloadInventoryLabelsPdf(params: {
  product_ids?: number[];
  low_stock?: boolean;
  location_id?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const url = getInventoryLabelsPdfUrl(params);
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const text = await res.text();
    let error = "Failed to generate labels";
    try {
      const j = JSON.parse(text) as { detail?: string };
      if (j.detail) error = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {
      if (text) error = text.slice(0, 100);
    }
    return { ok: false, error };
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition");
  const match = disposition?.match(/filename="?([^";]+)"?/);
  const filename = match ? match[1] : "inventory-labels.pdf";
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  return { ok: true };
}

// =====================================================
// CSV EXPORTS
// =====================================================

async function downloadCsvBlob(url: string, fallbackFilename: string): Promise<{ ok: boolean; error?: string }> {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const text = await res.text();
    let error = "Failed to export CSV";
    try {
      const j = JSON.parse(text) as { detail?: string };
      if (j.detail) error = typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail);
    } catch {
      if (text) error = text.slice(0, 100);
    }
    return { ok: false, error };
  }
  const blob = await res.blob();
  const disposition = res.headers.get("Content-Disposition");
  const match = disposition?.match(/filename="?([^";]+)"?/);
  const filename = match ? match[1] : fallbackFilename;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
  return { ok: true };
}

export async function downloadLevelsExportCsv(params: {
  q?: string;
  location_id?: string;
  low_stock?: boolean;
  negative?: boolean;
  is_active?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const sp = new URLSearchParams();
  if (params.q) sp.set("q", params.q);
  if (params.location_id) sp.set("location_id", params.location_id);
  if (params.low_stock) sp.set("low_stock", "1");
  if (params.negative) sp.set("negative", "1");
  if (params.is_active) sp.set("is_active", params.is_active);
  return downloadCsvBlob(`${djangoBaseUrl()}/bo/api/inventory/levels/export.csv?${sp.toString()}`, "stock_levels_export.csv");
}

export async function downloadMovementsExportCsv(params: {
  sku?: string;
  movement_type?: string;
  location_id?: string;
  date_from?: string;
  date_to?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const sp = new URLSearchParams();
  if (params.sku) sp.set("sku", params.sku);
  if (params.movement_type) sp.set("movement_type", params.movement_type);
  if (params.location_id) sp.set("location_id", params.location_id);
  if (params.date_from) sp.set("date_from", params.date_from);
  if (params.date_to) sp.set("date_to", params.date_to);
  return downloadCsvBlob(`${djangoBaseUrl()}/bo/api/inventory/movements/export.csv?${sp.toString()}`, "stock_movements_export.csv");
}
