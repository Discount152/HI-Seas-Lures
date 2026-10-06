import { apiBaseUrl, apiGet, apiGetWithParams, apiPost, apiGetBlob } from "@/bo/lib/api";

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
  const { status, data } = await apiGetWithParams<InventoryLookupResponse | { detail?: string }>(
    "/bo/api/inventory/lookup",
    {
      sku: params.sku,
      product_id: params.product_id,
      location_id: params.location_id,
    }
  );
  if (status !== 200 || !data || "detail" in data) return { status, data: null };
  return { status, data: data as InventoryLookupResponse };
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
  const { status, data } = await apiGetWithParams<StockLevelsListResponse | { error?: string }>(
    "/bo/api/inventory/levels",
    {
      q: params.q,
      location_id: params.location_id,
      is_active: params.is_active?.toString(),
      low_stock: params.low_stock ? "1" : undefined,
      negative: params.negative ? "1" : undefined,
      page: params.page,
      ordering: params.ordering,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as StockLevelsListResponse };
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
  const { status, data } = await apiGetWithParams<StockMovementsListResponse | { error?: string }>(
    "/bo/api/inventory/movements",
    {
      product_id: params.product_id,
      sku: params.sku,
      movement_type: params.movement_type,
      location_id: params.location_id,
      reference_type: params.reference_type,
      reference_id: params.reference_id,
      date_from: params.date_from,
      date_to: params.date_to,
      user_id: params.user_id,
      page: params.page,
      ordering: params.ordering,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as StockMovementsListResponse };
}

export async function getInventoryMovementDetail(
  movementId: string
): Promise<{ status: number; data: StockMovementDetailResponse | null }> {
  const { status, data } = await apiGet<StockMovementDetailResponse | { detail?: string }>(
    `/bo/api/inventory/movements/${movementId}`
  );
  if (status !== 200 || !data || "detail" in data) return { status, data: null };
  return { status, data: data as StockMovementDetailResponse };
}

export async function createStockMovement(
  request: CreateStockMovementRequest
): Promise<{ status: number; data: CreateStockMovementResponse | null }> {
  const { status, data } = await apiPost<CreateStockMovementResponse | { detail?: string }>(
    "/bo/api/inventory/movements",
    request
  );
  if ((status !== 200 && status !== 201) || !data || "detail" in data) return { status, data: null };
  return { status, data: data as CreateStockMovementResponse };
}

export async function getInventorySummary(params: {
  location_id?: string;
}): Promise<{ status: number; data: InventorySummaryResponse | null }> {
  const { status, data } = await apiGetWithParams<InventorySummaryResponse | { error?: string }>(
    "/bo/api/inventory/summary",
    { location_id: params.location_id }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as InventorySummaryResponse };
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
  return `${apiBaseUrl()}/bo/api/inventory/labels.pdf?${searchParams.toString()}`;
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
  const res = await apiGetBlob(`/bo/api/inventory/levels/export.csv?${sp.toString()}`);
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
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "stock_levels_export.csv";
  a.click();
  URL.revokeObjectURL(a.href);
  return { ok: true };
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
  const res = await apiGetBlob(`/bo/api/inventory/movements/export.csv?${sp.toString()}`);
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
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "stock_movements_export.csv";
  a.click();
  URL.revokeObjectURL(a.href);
  return { ok: true };
}
