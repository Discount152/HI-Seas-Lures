import { djangoBaseUrl, getCsrfToken } from "@/lib/django";

export type NetSalesResponse = {
  net_sales_cents: number;
  currency: "EUR";
  breakdown?: {
    gross_cents: number;
    returns_cents: number;
    discounts_cents: number;
    allowances_cents: number;
    shipping_costs_cents: number;
  };
};

export type NetSalesWeekCompareResponse = {
  currency: "EUR";
  net_sales_cents: number;
  previous_week_net_sales_cents: number;
  breakdown?: {
    current: Record<string, number>;
    previous: Record<string, number>;
  };
  warning?: string;
};

export async function getNetSales(): Promise<{ status: number; data: NetSalesResponse | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/metrics/net-sales/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: NetSalesResponse | null = null;
  try {
    data = (await res.json()) as NetSalesResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function getNetSalesWeekCompare(): Promise<{
  status: number;
  data: NetSalesWeekCompareResponse | null;
}> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/metrics/net-sales-week-compare/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: NetSalesWeekCompareResponse | null = null;
  try {
    data = (await res.json()) as NetSalesWeekCompareResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type FulfilledOrdersWeekCompareResponse = {
  current_week_fulfilled_orders: number;
  previous_week_fulfilled_orders: number;
  warning?: string;
};

export async function getFulfilledOrdersWeekCompare(): Promise<{
  status: number;
  data: FulfilledOrdersWeekCompareResponse | null;
}> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/metrics/orders-fulfilled-week-compare/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: FulfilledOrdersWeekCompareResponse | null = null;
  try {
    data = (await res.json()) as FulfilledOrdersWeekCompareResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type RevenueAnalyticsPoint = {
  day: string; // YYYY-MM-DD
  revenue_cents: number;
  orders: number;
};

export type RevenueAnalyticsResponse = {
  range: string;
  points: RevenueAnalyticsPoint[];
  warning?: string;
};

export async function getRevenueAnalytics(range: string): Promise<{
  status: number;
  data: RevenueAnalyticsResponse | null;
}> {
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/metrics/revenue-analytics/?range=${encodeURIComponent(range)}`,
    {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
    }
  );

  let data: RevenueAnalyticsResponse | null = null;
  try {
    data = (await res.json()) as RevenueAnalyticsResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type VisitorsWeekCompareResponse = {
  current_week_visitors: number;
  previous_week_visitors: number;
};

export async function getVisitorsWeekCompare(): Promise<{
  status: number;
  data: VisitorsWeekCompareResponse | null;
}> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/metrics/visitors-week-compare/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: VisitorsWeekCompareResponse | null = null;
  try {
    data = (await res.json()) as VisitorsWeekCompareResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type VisitorsRangeCompareResponse = {
  visitors: number;
  compare?: { visitors: number };
};

export async function getVisitorsRangeCompare(params: {
  range: string;
  compare?: boolean;
}): Promise<{ status: number; data: VisitorsRangeCompareResponse | null }> {
  const searchParams = new URLSearchParams();
  searchParams.set("range", params.range);
  if (params.compare) searchParams.set("compare", "1");
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/metrics/visitors-range-compare/?${searchParams.toString()}`,
    {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
    }
  );
  let data: VisitorsRangeCompareResponse | null = null;
  try {
    data = (await res.json()) as VisitorsRangeCompareResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

// =====================================================
// ORDERS API
// =====================================================

export type OrderListItem = {
  id: number;
  created_at: string;
  status: string;
  invoice_number: string | null;
  invoice_date: string | null;
  supply_date: string | null;
  total_vat_cents: number;
  email: string;
  shipping_name: string;
  shipping_postcode: string;
  shipping_country: string;
  items_count: number;
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  total_cents: number;
  stripe_payment_intent_id: string;
  user_id: number | null;
};

export type OrdersListResponse = {
  results: OrderListItem[];
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
  has_next: boolean;
  has_previous: boolean;
  next: number | null;
  previous: number | null;
};

export async function getOrdersList(params: {
  date_from?: string;
  date_to?: string;
  status?: string;
  q?: string;
  min_total?: string;
  max_total?: string;
  country?: string;
  user_type?: string;
  ordering?: string;
  page?: number;
}): Promise<{ status: number; data: OrdersListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);
  if (params.status) searchParams.set("status", params.status);
  if (params.q) searchParams.set("q", params.q);
  if (params.min_total) searchParams.set("min_total", params.min_total);
  if (params.max_total) searchParams.set("max_total", params.max_total);
  if (params.country) searchParams.set("country", params.country);
  if (params.user_type) searchParams.set("user_type", params.user_type);
  if (params.ordering) searchParams.set("ordering", params.ordering);
  if (params.page) searchParams.set("page", String(params.page));

  const res = await fetch(`${djangoBaseUrl()}/bo/api/orders/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: OrdersListResponse | null = null;
  try {
    data = (await res.json()) as OrdersListResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type OrderDetailResponse = {
  id: number;
  created_at: string;
  updated_at: string;
  status: string;
  invoice_number: string | null;
  invoice_date: string | null;
  supply_date: string | null;
  customer_vat_id: string;
  simplified_invoice?: boolean;
  total_vat_cents: number;
  email: string;
  phone: string;
  shipping_name: string;
  shipping_street: string;
  shipping_city: string;
  shipping_postcode: string;
  shipping_country: string;
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  stripe_payment_intent_id: string;
  user_id: number | null;
  items: Array<{
    id: number;
    product_id: number;
    product_name: string;
    product_slug?: string | null;
    unit_price_cents: number;
    quantity: number;
    line_total_cents: number;
    weight_grams: number;
    vat_rate_percent: number;
    vat_cents: number;
  }>;
};

export async function getOrderDetail(orderId: number): Promise<{ status: number; data: OrderDetailResponse | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/orders/${orderId}/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: OrderDetailResponse | null = null;
  try {
    data = (await res.json()) as OrderDetailResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type OrderDocumentItem = {
  id: number;
  kind: string;
  file: string | null;
  file_name: string | null;
  uploaded_at: string;
};

export type DocumentArchiveItem = OrderDocumentItem & {
  linked_type: "order" | "purchase" | "payroll" | "other";
  linked_id: number;
};

export type DocumentsListResponse = { results: DocumentArchiveItem[]; count: number };

export async function getDocumentsList(params?: {
  kind?: string;
  linked_type?: string;
  date_from?: string;
  date_to?: string;
}): Promise<{ status: number; data: DocumentsListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params?.kind) searchParams.set("kind", params.kind);
  if (params?.linked_type) searchParams.set("linked_type", params.linked_type);
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  const qs = searchParams.toString();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/documents/${qs ? `?${qs}` : ""}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: DocumentsListResponse | null = null;
  try {
    data = (await res.json()) as DocumentsListResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

// ---- P3: Deductions (time & mileage) ----
export type TimeEntryItem = {
  id: number;
  user_id: number;
  date: string;
  hours: string;
  description: string;
  category: string;
  created_at: string;
};
export type TimeEntriesResponse = { results: TimeEntryItem[]; count: number };

export async function getTimeEntries(params?: { date_from?: string; date_to?: string }): Promise<{
  status: number;
  data: TimeEntriesResponse | null;
}> {
  const sp = new URLSearchParams();
  if (params?.date_from) sp.set("date_from", params.date_from);
  if (params?.date_to) sp.set("date_to", params.date_to);
  const url = `${djangoBaseUrl()}/bo/api/deductions/time/${sp.toString() ? `?${sp.toString()}` : ""}`.replace("/time/?", "/time?");
  const res = await fetch(url, { method: "GET", credentials: "include", headers: { Accept: "application/json" } });
  let data: TimeEntriesResponse | null = null;
  try {
    data = (await res.json()) as TimeEntriesResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function createTimeEntry(body: {
  date: string;
  hours: number | string;
  description?: string;
  category?: string;
}): Promise<{ status: number; data: TimeEntryItem | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/deductions/time/create/`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRFToken": getCsrfToken() ?? "" },
    body: JSON.stringify(body),
  });
  let data: TimeEntryItem | null = null;
  try {
    data = (await res.json()) as TimeEntryItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function updateTimeEntry(
  entryId: number,
  body: { date?: string; hours?: number | string; description?: string; category?: string }
): Promise<{ status: number; data: TimeEntryItem | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/deductions/time/${entryId}/`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRFToken": getCsrfToken() ?? "" },
    body: JSON.stringify(body),
  });
  let data: TimeEntryItem | null = null;
  try {
    data = (await res.json()) as TimeEntryItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function deleteTimeEntry(entryId: number): Promise<{ status: number }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/deductions/time/${entryId}/`, {
    method: "DELETE",
    credentials: "include",
    headers: { "X-CSRFToken": getCsrfToken() ?? "" },
  });
  return { status: res.status };
}

export function getTimeEntriesExportUrl(params?: { date_from?: string; date_to?: string }): string {
  const sp = new URLSearchParams();
  if (params?.date_from) sp.set("date_from", params.date_from);
  if (params?.date_to) sp.set("date_to", params.date_to);
  return `${djangoBaseUrl()}/bo/api/deductions/time/export.csv${sp.toString() ? `?${sp.toString()}` : ""}`;
}

export type MileageEntryItem = {
  id: number;
  user_id: number;
  date: string;
  km: string;
  description: string;
  purpose: string;
  created_at: string;
};
export type MileageEntriesResponse = { results: MileageEntryItem[]; count: number };

export async function getMileageEntries(params?: { date_from?: string; date_to?: string }): Promise<{
  status: number;
  data: MileageEntriesResponse | null;
}> {
  const sp = new URLSearchParams();
  if (params?.date_from) sp.set("date_from", params.date_from);
  if (params?.date_to) sp.set("date_to", params.date_to);
  const url = `${djangoBaseUrl()}/bo/api/deductions/mileage/${sp.toString() ? `?${sp.toString()}` : ""}`.replace("/mileage/?", "/mileage?");
  const res = await fetch(url, { method: "GET", credentials: "include", headers: { Accept: "application/json" } });
  let data: MileageEntriesResponse | null = null;
  try {
    data = (await res.json()) as MileageEntriesResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function createMileageEntry(body: {
  date: string;
  km: number | string;
  description?: string;
  purpose?: string;
}): Promise<{ status: number; data: MileageEntryItem | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/deductions/mileage/create/`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRFToken": getCsrfToken() ?? "" },
    body: JSON.stringify(body),
  });
  let data: MileageEntryItem | null = null;
  try {
    data = (await res.json()) as MileageEntryItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function deleteMileageEntry(entryId: number): Promise<{ status: number }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/deductions/mileage/${entryId}/`, {
    method: "DELETE",
    credentials: "include",
    headers: { "X-CSRFToken": getCsrfToken() ?? "" },
  });
  return { status: res.status };
}

export function getMileageEntriesExportUrl(params?: { date_from?: string; date_to?: string }): string {
  const sp = new URLSearchParams();
  if (params?.date_from) sp.set("date_from", params.date_from);
  if (params?.date_to) sp.set("date_to", params.date_to);
  return `${djangoBaseUrl()}/bo/api/deductions/mileage/export.csv${sp.toString() ? `?${sp.toString()}` : ""}`;
}

// ---- P3: Bank transactions ----
export type BankTransactionItem = {
  id: number;
  date: string;
  amount_cents: number;
  currency: string;
  counterparty_name: string;
  counterparty_iban: string;
  reference: string;
  imported_at: string;
  source_file: string;
  order_id: number | null;
  purchase_id: number | null;
};
export type BankTransactionsResponse = { results: BankTransactionItem[]; count: number };

export async function getBankTransactions(params?: {
  date_from?: string;
  date_to?: string;
  has_order?: "true" | "false";
  has_purchase?: "true" | "false";
}): Promise<{ status: number; data: BankTransactionsResponse | null }> {
  const sp = new URLSearchParams();
  if (params?.date_from) sp.set("date_from", params.date_from);
  if (params?.date_to) sp.set("date_to", params.date_to);
  if (params?.has_order) sp.set("has_order", params.has_order);
  if (params?.has_purchase) sp.set("has_purchase", params.has_purchase);
  const url = `${djangoBaseUrl()}/bo/api/bank/transactions/${sp.toString() ? `?${sp.toString()}` : ""}`.replace("/transactions/?", "/transactions?");
  const res = await fetch(url, { method: "GET", credentials: "include", headers: { Accept: "application/json" } });
  let data: BankTransactionsResponse | null = null;
  try {
    data = (await res.json()) as BankTransactionsResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function importBankTransactionsCsv(file: File): Promise<{
  status: number;
  data: { created: number; errors: string[] } | null;
}> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await fetch(`${djangoBaseUrl()}/bo/api/bank/transactions/import/`, {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRFToken": getCsrfToken() ?? "" },
    body: formData,
  });
  let data: { created: number; errors: string[] } | null = null;
  try {
    data = (await res.json()) as { created: number; errors: string[] };
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function patchBankTransaction(
  transactionId: number,
  body: { order_id?: number | null; purchase_id?: number | null }
): Promise<{ status: number; data: BankTransactionItem | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/bank/transactions/${transactionId}/`, {
    method: "PATCH",
    credentials: "include",
    headers: { "Content-Type": "application/json", "X-CSRFToken": getCsrfToken() ?? "" },
    body: JSON.stringify(body),
  });
  let data: BankTransactionItem | null = null;
  try {
    data = (await res.json()) as BankTransactionItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export type OrderDocumentsResponse = { results: OrderDocumentItem[] };

export async function getOrderDocuments(orderId: number): Promise<{
  status: number;
  data: OrderDocumentsResponse | null;
}> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/orders/${orderId}/documents/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: OrderDocumentsResponse | null = null;
  try {
    data = (await res.json()) as OrderDocumentsResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function uploadOrderDocument(
  orderId: number,
  file: File,
  kind?: string
): Promise<{ status: number; data: OrderDocumentItem | null }> {
  const csrfToken = getCsrfToken();
  const formData = new FormData();
  formData.append("file", file);
  if (kind) formData.append("kind", kind);
  const res = await fetch(`${djangoBaseUrl()}/bo/api/orders/${orderId}/documents/upload/`, {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRFToken": csrfToken ?? "" },
    body: formData,
  });
  let data: OrderDocumentItem | null = null;
  try {
    data = (await res.json()) as OrderDocumentItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export type OrdersSummaryResponse = {
  kpis: {
    net_merch_sales_cents: number;
    orders_paid: number;
    aov_cents: number;
    discount_cents: number;
    discount_rate_bps: number; // basis points (825 = 8.25%)
    shipping_cents: number;
    pending: number;
    failed: number;
  };
  series_daily: Array<{
    date: string;
    net_merch_sales_cents: number;
    orders_paid: number;
  }>;
  status_breakdown: {
    paid: number;
    pending: number;
    failed: number;
  };
  top_shipping_countries: Array<{ country: string; orders: number }>;
  compare?: {
    net_merch_sales_cents: number;
    orders_paid: number;
    aov_cents: number;
  };
};

export async function getOrdersSummary(params: {
  range?: string;
  compare?: boolean;
  status?: string;
}): Promise<{ status: number; data: OrdersSummaryResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);
  if (params.compare) searchParams.set("compare", "1");
  if (params.status) searchParams.set("status", params.status);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/pages/orders/summary/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: OrdersSummaryResponse | null = null;
  try {
    data = (await res.json()) as OrdersSummaryResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

// =====================================================
// PRODUCTS API — re-export canonical types from products.ts
// =====================================================

import type { ProductListItem, ProductsListResponse } from "@/lib/products";
export type { ProductListItem, ProductsListResponse };

export async function getProductsList(params: {
  q?: string;
  is_active?: string;
  archived?: string;
  ordering?: string;
  page?: number;
  page_size?: number;
  date_from?: string;
  date_to?: string;
  range?: string;
}): Promise<{ status: number; data: ProductsListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.q) searchParams.set("q", params.q);
  if (params.is_active) searchParams.set("is_active", params.is_active);
  if (params.archived) searchParams.set("archived", params.archived);
  if (params.ordering) searchParams.set("ordering", params.ordering);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.page_size) searchParams.set("page_size", String(params.page_size));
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

export type ProductDetailResponse = {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  weight_grams: number;
  vat_rate?: number;
  is_active: boolean;
  is_archived?: boolean;
  image_url?: string;
  primary_image_url?: string;
  created_at: string;
  updated_at?: string;
  sku?: string | null;
  gallery_images?: Array<{
    id: number;
    image_url: string;
    alt_text: string;
    sort_order: number;
  }>;
  images?: Array<{
    id: number;
    url: string;
    alt_text: string;
    sort_order: number;
    is_primary: boolean;
  }>;
};

export async function getProductDetail(productId: number): Promise<{ status: number; data: ProductDetailResponse | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/${productId}/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: ProductDetailResponse | null = null;
  try {
    data = (await res.json()) as ProductDetailResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function updateProduct(
  productId: number,
  updates: {
    name?: string;
    slug?: string;
    price_cents?: number;
    weight_grams?: number;
    vat_rate?: number;
    description?: string;
    is_active?: boolean;
    sku?: string | null;
  }
): Promise<{ status: number; data: ProductDetailResponse | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/products/${productId}/`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(csrfToken && { "X-CSRFToken": csrfToken }),
    },
    body: JSON.stringify(updates),
  });

  let data: ProductDetailResponse | null = null;
  try {
    data = (await res.json()) as ProductDetailResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type ProductsSummaryResponse = {
  kpis: {
    active_products: number;
    out_of_stock: number;
    published: number;
    products_sold: number;
    units_sold: number;
    revenue_cents: number;
    low_stock_count?: number;
  };
  top_by_revenue: Array<{
    product_id: number;
    product_name: string;
    revenue_cents: number;
    units: number;
  }>;
  top_by_units: Array<{
    product_id: number;
    product_name: string;
    units: number;
    revenue_cents: number;
  }>;
  series_new_products: Array<{
    date: string;
    count: number;
  }>;
};

export async function getProductsSummary(params: { range?: string }): Promise<{ status: number; data: ProductsSummaryResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/pages/products/summary/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: ProductsSummaryResponse | null = null;
  try {
    data = (await res.json()) as ProductsSummaryResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

// =====================================================
// CUSTOMERS API
// =====================================================

export type CustomerListItem = {
  email: string;
  email_key: string;
  lifetime_orders_count: number; // Lifetime total (date range filters who appears, but totals are lifetime)
  lifetime_spend_cents: number; // Lifetime total
  last_order_date: string | null;
  user_id: number | null;
  is_member: boolean;
  aov_cents: number;
};

export type CustomersListResponse = {
  results: CustomerListItem[];
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
  has_next: boolean;
  has_previous: boolean;
  next: number | null;
  previous: number | null;
};

export async function getCustomersList(params: {
  q?: string;
  user_type?: string;
  is_member?: string;
  page?: number;
  date_from?: string;
  date_to?: string;
}): Promise<{ status: number; data: CustomersListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.q) searchParams.set("q", params.q);
  if (params.user_type) searchParams.set("user_type", params.user_type);
  if (params.is_member) searchParams.set("is_member", params.is_member);
  if (params.page) searchParams.set("page", String(params.page));
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/customers/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: CustomersListResponse | null = null;
  try {
    data = (await res.json()) as CustomersListResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type CustomerDetailResponse = {
  email: string;
  phone: string;
  user_id: number | null;
  is_member: boolean;
  lifetime_orders_count: number;
  lifetime_spend_cents: number;
  aov_cents: number;
  first_order_date: string | null;
  last_order_date: string | null;
  order_history: Array<{
    id: number;
    created_at: string;
    status: string;
    total_cents: number;
    shipping_name: string;
    shipping_postcode: string;
    shipping_country: string;
  }>;
  shipping_addresses: Array<{
    name: string;
    street: string;
    city: string;
    postcode: string;
    country: string;
  }>;
};

export async function getCustomerDetail(emailKey: string): Promise<{ status: number; data: CustomerDetailResponse | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/customers/${encodeURIComponent(emailKey)}/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: CustomerDetailResponse | null = null;
  try {
    data = (await res.json()) as CustomerDetailResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type CustomersSummaryResponse = {
  kpis: {
    unique_customers: number;
    new_customers: number;
    returning_customers: number;
    repeat_purchase_rate: number;
    avg_orders_per_customer: number;
    avg_lifetime_spend_cents?: number;
  };
  compare?: {
    unique_customers: number;
  };
};

export async function getCustomersSummary(params: {
  date_from?: string;
  date_to?: string;
  compare?: boolean;
}): Promise<{ status: number; data: CustomersSummaryResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);
  if (params.compare) searchParams.set("compare", "1");

  const res = await fetch(`${djangoBaseUrl()}/bo/api/pages/customers/summary/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: CustomersSummaryResponse | null = null;
  try {
    data = (await res.json()) as CustomersSummaryResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export type BulkStatusUpdateResponse = {
  updated: number;
  failed: number;
  errors: Array<{
    order_id: number;
    reason: string;
  }>;
};

export async function bulkUpdateOrderStatus(
  orderIds: number[],
  status: "paid" | "pending" | "failed"
): Promise<{ status: number; data: BulkStatusUpdateResponse | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/orders/bulk-status/`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(csrfToken && { "X-CSRFToken": csrfToken }),
    },
    body: JSON.stringify({
      order_ids: orderIds,
      status: status,
    }),
  });

  let data: BulkStatusUpdateResponse | null = null;
  try {
    data = (await res.json()) as BulkStatusUpdateResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

export async function exportOrdersCSV(params: {
  date_from?: string;
  date_to?: string;
  status?: string;
  q?: string;
  min_total?: string;
  max_total?: string;
  country?: string;
  user_type?: string;
  ordering?: string;
}): Promise<void> {
  const searchParams = new URLSearchParams();
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);
  if (params.status) searchParams.set("status", params.status);
  if (params.q) searchParams.set("q", params.q);
  if (params.min_total) searchParams.set("min_total", params.min_total);
  if (params.max_total) searchParams.set("max_total", params.max_total);
  if (params.country) searchParams.set("country", params.country);
  if (params.user_type) searchParams.set("user_type", params.user_type);
  if (params.ordering) searchParams.set("ordering", params.ordering);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/orders/export.csv?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "text/csv" },
  });

  if (!res.ok) {
    throw new Error(`Export failed: ${res.status} ${res.statusText}`);
  }

  // Download the CSV file
  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `orders-export-${new Date().toISOString().split("T")[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.URL.revokeObjectURL(url);
}

// =====================================================
// DISCOUNTS API
// =====================================================

export type DiscountsSummaryResponse = {
  kpis: {
    discounted_orders_count: number;
    discounted_revenue_cents: number;
    total_discount_cents: number;
    avg_discount_per_discounted_cents: number;
    aov_discounted_cents: number;
    aov_non_discounted_cents: number;
  };
  series_daily: Array<{
    date: string;
    discount_cents: number;
    discounted_orders: number;
    total_orders: number;
    discounted_share: number;
  }>;
};

export async function getDiscountsSummary(params: { range?: string }): Promise<{ status: number; data: DiscountsSummaryResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);

  const res = await fetch(`${djangoBaseUrl()}/bo/api/pages/discounts/summary/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  let data: DiscountsSummaryResponse | null = null;
  try {
    data = (await res.json()) as DiscountsSummaryResponse;
  } catch {
    data = null;
  }

  return { status: res.status, data };
}

// =====================================================
// FINANCE (Phase 5)
// =====================================================

export type FinanceSummaryResponse = {
  kpis: {
    revenue_cents: number;
    cogs_cents: number;
    gross_profit_cents: number;
    tax_cents: number;
    orders_count: number;
  };
  series_daily: Array<{ date: string; revenue_cents: number }>;
};

export async function getFinanceSummary(params: { range?: string }): Promise<{
  status: number;
  data: FinanceSummaryResponse | null;
}> {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/pages/finance/summary/?${searchParams.toString()}`,
    { method: "GET", credentials: "include", headers: { Accept: "application/json" } }
  );
  let data: FinanceSummaryResponse | null = null;
  try {
    data = (await res.json()) as FinanceSummaryResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

/** Phase 3: Analytics/BI data feed — combined KPIs for export. */
export async function getAnalyticsFeed(params: {
  date_from: string;
  date_to: string;
}): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const searchParams = new URLSearchParams({
    date_from: params.date_from,
    date_to: params.date_to,
  });
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/analytics/feed/?${searchParams.toString()}`,
    { method: "GET", credentials: "include", headers: { Accept: "application/json" } }
  );
  let data: Record<string, unknown> | null = null;
  try {
    data = (await res.json()) as Record<string, unknown>;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

// =====================================================
// COMPANY SETTINGS (Tax compliance P0)
// =====================================================

export type CompanySettingsResponse = {
  company_name: string;
  company_address: string;
  vat_number: string;
  next_invoice_number: number;
};

export async function getCompanySettings(): Promise<{
  status: number;
  data: CompanySettingsResponse | null;
}> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/settings/company/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: CompanySettingsResponse | null = null;
  try {
    data = (await res.json()) as CompanySettingsResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function patchCompanySettings(payload: {
  company_name?: string;
  company_address?: string;
  vat_number?: string;
}): Promise<{ status: number; data: CompanySettingsResponse | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/settings/company/`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-CSRFToken": csrfToken ?? "",
    },
    body: JSON.stringify(payload),
  });
  let data: CompanySettingsResponse | null = null;
  try {
    data = (await res.json()) as CompanySettingsResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

// =====================================================
// VAT SUMMARY (Tax compliance P0)
// =====================================================

export type FinanceVatSummaryResponse = {
  period: { start: string; end: string };
  by_rate: Array<{ rate: number; turnover_cents: number; vat_cents: number }>;
  total_turnover_cents: number;
  total_vat_cents: number;
  deductible_vat_cents: number;
  net_vat_cents: number;
};

export type FinanceLedgerSummaryResponse = {
  period: { start: string; end: string };
  income_cents: number;
  expenses_cents: number;
  vat_collected_cents: number;
  vat_deductible_cents: number;
  net_vat_cents: number;
  profit_relevant_cents: number;
};

export async function getFinanceLedgerSummary(params: { range?: string }): Promise<{
  status: number;
  data: FinanceLedgerSummaryResponse | null;
}> {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/pages/finance/ledger-summary/?${searchParams.toString()}`,
    { method: "GET", credentials: "include", headers: { Accept: "application/json" } }
  );
  let data: FinanceLedgerSummaryResponse | null = null;
  try {
    data = (await res.json()) as FinanceLedgerSummaryResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export type ReceivablesItem = { id: number; created_at: string; email: string; shipping_name: string; total_cents: number };
export type OrdersReceivablesResponse = { results: ReceivablesItem[]; total_due_cents: number; count: number };

export async function getOrdersReceivables(): Promise<{ status: number; data: OrdersReceivablesResponse | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/orders/receivables/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: OrdersReceivablesResponse | null = null;
  try {
    data = (await res.json()) as OrdersReceivablesResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function getFinanceVatSummary(params: {
  range?: string;
  start_date?: string;
  end_date?: string;
}): Promise<{ status: number; data: FinanceVatSummaryResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);
  if (params.start_date) searchParams.set("start_date", params.start_date);
  if (params.end_date) searchParams.set("end_date", params.end_date);
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/pages/finance/vat-summary/?${searchParams.toString()}`,
    { method: "GET", credentials: "include", headers: { Accept: "application/json" } }
  );
  let data: FinanceVatSummaryResponse | null = null;
  try {
    data = (await res.json()) as FinanceVatSummaryResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function getTaxCalendar(params?: { days_ahead?: number }): Promise<{
  status: number;
  data: { results: TaxDeadlineItem[] } | null;
}> {
  const searchParams = new URLSearchParams();
  if (params?.days_ahead != null) searchParams.set("days_ahead", String(params.days_ahead));
  const qs = searchParams.toString();
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/pages/tax/calendar/${qs ? `?${qs}` : ""}`,
    { method: "GET", credentials: "include", headers: { Accept: "application/json" } }
  );
  let data: { results: TaxDeadlineItem[] } | null = null;
  try {
    data = (await res.json()) as { results: TaxDeadlineItem[] };
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export type TaxDeadlineItem = {
  id: number;
  deadline_type: string;
  due_date: string;
  reminder_days: number;
  label: string;
};

// =====================================================
// PAYROLL (P1)
// =====================================================

export type PayrollEmployeeItem = { id: number; name: string; identifier: string; created_at: string };
export type PayrollPaymentItem = {
  id: number;
  employee_id: number;
  employee_name: string;
  payment_date: string;
  gross_amount_cents: number;
  note: string;
  created_at: string;
};

export async function getPayrollEmployees(): Promise<{ status: number; data: { results: PayrollEmployeeItem[] } | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/payroll/employees/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: { results: PayrollEmployeeItem[] } | null = null;
  try {
    data = (await res.json()) as { results: PayrollEmployeeItem[] };
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function createPayrollEmployee(payload: { name: string; identifier?: string }): Promise<{ status: number; data: PayrollEmployeeItem | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/payroll/employees/create/`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-CSRFToken": csrfToken ?? "" },
    body: JSON.stringify(payload),
  });
  let data: PayrollEmployeeItem | null = null;
  try {
    data = (await res.json()) as PayrollEmployeeItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function getPayrollPayments(params?: { employee_id?: number; date_from?: string; date_to?: string }): Promise<{
  status: number;
  data: { results: PayrollPaymentItem[] } | null;
}> {
  const searchParams = new URLSearchParams();
  if (params?.employee_id != null) searchParams.set("employee_id", String(params.employee_id));
  if (params?.date_from) searchParams.set("date_from", params.date_from);
  if (params?.date_to) searchParams.set("date_to", params.date_to);
  const qs = searchParams.toString();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/payroll/payments/${qs ? `?${qs}` : ""}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: { results: PayrollPaymentItem[] } | null = null;
  try {
    data = (await res.json()) as { results: PayrollPaymentItem[] };
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function createPayrollPayment(payload: {
  employee_id: number;
  payment_date: string;
  gross_amount_cents: number;
  note?: string;
}): Promise<{ status: number; data: PayrollPaymentItem | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/payroll/payments/create/`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json", Accept: "application/json", "X-CSRFToken": csrfToken ?? "" },
    body: JSON.stringify(payload),
  });
  let data: PayrollPaymentItem | null = null;
  try {
    data = (await res.json()) as PayrollPaymentItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

/** URL to download VAT report CSV (open in new tab or use as link href). */
export function getFinanceVatExportUrl(params: { range?: string; start_date?: string; end_date?: string }): string {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);
  if (params.start_date) searchParams.set("start_date", params.start_date);
  if (params.end_date) searchParams.set("end_date", params.end_date);
  return `${djangoBaseUrl()}/bo/api/pages/finance/vat-export.csv?${searchParams.toString()}`;
}

// =====================================================
// PURCHASES (P1)
// =====================================================

export type PurchaseListItem = {
  id: number;
  supplier_name: string;
  supplier_vat_id: string;
  invoice_number: string;
  invoice_date: string | null;
  supply_date: string | null;
  description: string;
  amount_ex_vat_cents: number;
  vat_rate_percent: number;
  vat_cents: number;
  amount_incl_vat_cents: number;
  category: string;
  created_at: string;
  updated_at: string;
};

export type PurchasesListResponse = {
  results: PurchaseListItem[];
  count: number;
  page: number;
  page_size: number;
  num_pages: number;
  has_next: boolean;
  has_previous: boolean;
};

export async function getPurchasesList(params: {
  date_from?: string;
  date_to?: string;
  supplier?: string;
  category?: string;
  ordering?: string;
  page?: number;
}): Promise<{ status: number; data: PurchasesListResponse | null }> {
  const searchParams = new URLSearchParams();
  if (params.date_from) searchParams.set("date_from", params.date_from);
  if (params.date_to) searchParams.set("date_to", params.date_to);
  if (params.supplier) searchParams.set("supplier", params.supplier);
  if (params.category) searchParams.set("category", params.category);
  if (params.ordering) searchParams.set("ordering", params.ordering);
  if (params.page != null) searchParams.set("page", String(params.page));
  const res = await fetch(`${djangoBaseUrl()}/bo/api/purchases/?${searchParams.toString()}`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: PurchasesListResponse | null = null;
  try {
    data = (await res.json()) as PurchasesListResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function createPurchase(payload: {
  supplier_name: string;
  supplier_vat_id?: string;
  invoice_number?: string;
  invoice_date?: string;
  supply_date?: string;
  description?: string;
  amount_ex_vat_cents?: number;
  vat_rate_percent?: number;
  vat_cents?: number;
  amount_incl_vat_cents?: number;
  category?: string;
}): Promise<{ status: number; data: PurchaseListItem | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/purchases/`, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-CSRFToken": csrfToken ?? "",
    },
    body: JSON.stringify(payload),
  });
  let data: PurchaseListItem | null = null;
  try {
    data = (await res.json()) as PurchaseListItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function getPurchaseDetail(purchaseId: number): Promise<{ status: number; data: PurchaseListItem | null }> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/purchases/${purchaseId}/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: PurchaseListItem | null = null;
  try {
    data = (await res.json()) as PurchaseListItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function updatePurchase(
  purchaseId: number,
  payload: Partial<PurchaseListItem>
): Promise<{ status: number; data: PurchaseListItem | null }> {
  const csrfToken = getCsrfToken();
  const res = await fetch(`${djangoBaseUrl()}/bo/api/purchases/${purchaseId}/`, {
    method: "PATCH",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      "X-CSRFToken": csrfToken ?? "",
    },
    body: JSON.stringify(payload),
  });
  let data: PurchaseListItem | null = null;
  try {
    data = (await res.json()) as PurchaseListItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export const PURCHASE_CATEGORIES = [
  { value: "stock", label: "Stock" },
  { value: "marketing", label: "Marketing" },
  { value: "shipping", label: "Shipping" },
  { value: "professional_fees", label: "Professional fees" },
  { value: "other", label: "Other" },
] as const;

export async function getPurchaseDocuments(purchaseId: number): Promise<{
  status: number;
  data: { results: OrderDocumentItem[] } | null;
}> {
  const res = await fetch(`${djangoBaseUrl()}/bo/api/purchases/${purchaseId}/documents/`, {
    method: "GET",
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  let data: { results: OrderDocumentItem[] } | null = null;
  try {
    data = (await res.json()) as { results: OrderDocumentItem[] };
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function uploadPurchaseDocument(
  purchaseId: number,
  file: File,
  kind?: string
): Promise<{ status: number; data: OrderDocumentItem | null }> {
  const csrfToken = getCsrfToken();
  const formData = new FormData();
  formData.append("file", file);
  if (kind) formData.append("kind", kind);
  const res = await fetch(`${djangoBaseUrl()}/bo/api/purchases/${purchaseId}/documents/upload/`, {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRFToken": csrfToken ?? "" },
    body: formData,
  });
  let data: OrderDocumentItem | null = null;
  try {
    data = (await res.json()) as OrderDocumentItem;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

// =====================================================
// DASHBOARD (recent orders, recent activity)
// =====================================================

export type DashboardRecentOrderItem = {
  id: number;
  created_at: string;
  status: string;
  shipping_name: string;
  email: string;
  total_cents: number;
  items_count: number;
  first_item_product_name: string | null;
};

export type DashboardRecentOrdersResponse = {
  results: DashboardRecentOrderItem[];
};

export type DashboardActivityItem = {
  type: "order_paid" | "low_stock";
  at: string;
  description: string;
  order_id?: number;
  product_id?: number;
};

export type DashboardRecentActivityResponse = {
  results: DashboardActivityItem[];
};

export async function getDashboardRecentOrders(params?: { limit?: number }): Promise<{
  status: number;
  data: DashboardRecentOrdersResponse | null;
}> {
  const searchParams = new URLSearchParams();
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/pages/dashboard/recent-orders/?${searchParams.toString()}`,
    { method: "GET", credentials: "include", headers: { Accept: "application/json" } }
  );
  let data: DashboardRecentOrdersResponse | null = null;
  try {
    data = (await res.json()) as DashboardRecentOrdersResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}

export async function getDashboardRecentActivity(params?: { limit?: number }): Promise<{
  status: number;
  data: DashboardRecentActivityResponse | null;
}> {
  const searchParams = new URLSearchParams();
  if (params?.limit) searchParams.set("limit", String(params.limit));
  const res = await fetch(
    `${djangoBaseUrl()}/bo/api/pages/dashboard/recent-activity/?${searchParams.toString()}`,
    { method: "GET", credentials: "include", headers: { Accept: "application/json" } }
  );
  let data: DashboardRecentActivityResponse | null = null;
  try {
    data = (await res.json()) as DashboardRecentActivityResponse;
  } catch {
    data = null;
  }
  return { status: res.status, data };
}
