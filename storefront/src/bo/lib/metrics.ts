import { apiBaseUrl, apiGet, apiGetWithParams, apiGetBlob, apiPatch, apiPost, apiPostFormData, apiDelete } from "@/bo/lib/api";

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
  const { status, data } = await apiGet<NetSalesResponse | { error?: string }>("/bo/api/metrics/net-sales");
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as NetSalesResponse };
}

export async function getNetSalesWeekCompare(): Promise<{
  status: number;
  data: NetSalesWeekCompareResponse | null;
}> {
  const { status, data } = await apiGet<NetSalesWeekCompareResponse | { error?: string }>(
    "/bo/api/metrics/net-sales-week-compare"
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as NetSalesWeekCompareResponse };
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
  const { status, data } = await apiGet<FulfilledOrdersWeekCompareResponse | { error?: string }>(
    "/bo/api/metrics/orders-fulfilled-week-compare"
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as FulfilledOrdersWeekCompareResponse };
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
  const { status, data } = await apiGetWithParams<RevenueAnalyticsResponse | { error?: string }>(
    "/bo/api/metrics/revenue-analytics",
    { range }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as RevenueAnalyticsResponse };
}

export type VisitorsWeekCompareResponse = {
  current_week_visitors: number;
  previous_week_visitors: number;
};

export async function getVisitorsWeekCompare(): Promise<{
  status: number;
  data: VisitorsWeekCompareResponse | null;
}> {
  const { status, data } = await apiGet<VisitorsWeekCompareResponse | { error?: string }>(
    "/bo/api/metrics/visitors-week-compare"
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as VisitorsWeekCompareResponse };
}

export type VisitorsRangeCompareResponse = {
  visitors: number;
  compare?: { visitors: number };
};

export async function getVisitorsRangeCompare(params: {
  range: string;
  compare?: boolean;
}): Promise<{ status: number; data: VisitorsRangeCompareResponse | null }> {
  const { status, data } = await apiGetWithParams<VisitorsRangeCompareResponse | { error?: string }>(
    "/bo/api/metrics/visitors-range-compare",
    { range: params.range, compare: params.compare ? "1" : undefined }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as VisitorsRangeCompareResponse };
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
  const { status, data } = await apiGetWithParams<OrdersListResponse | { error?: string }>(
    "/bo/api/orders",
    {
      date_from: params.date_from,
      date_to: params.date_to,
      status: params.status,
      q: params.q,
      min_total: params.min_total,
      max_total: params.max_total,
      country: params.country,
      user_type: params.user_type,
      ordering: params.ordering,
      page: params.page,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as OrdersListResponse };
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
  const { status, data } = await apiGet<OrderDetailResponse | { error?: string }>(
    `/bo/api/orders/${orderId}`
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as OrderDetailResponse };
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
  const { status, data } = await apiGet<DocumentsListResponse>(`/bo/api/documents${qs ? `?${qs}` : ""}`);
  return { status, data };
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
  const qs = sp.toString();
  const { status, data } = await apiGet<TimeEntriesResponse>(`/bo/api/deductions/time${qs ? `?${qs}` : ""}`);
  return { status, data };
}

export async function createTimeEntry(body: {
  date: string;
  hours: number | string;
  description?: string;
  category?: string;
}): Promise<{ status: number; data: TimeEntryItem | null }> {
  const { status, data } = await apiPost<TimeEntryItem>("/bo/api/deductions/time/create", body);
  return { status, data };
}

export async function updateTimeEntry(
  entryId: number,
  body: { date?: string; hours?: number | string; description?: string; category?: string }
): Promise<{ status: number; data: TimeEntryItem | null }> {
  const { status, data } = await apiPatch<TimeEntryItem>(`/bo/api/deductions/time/${entryId}`, body);
  return { status, data };
}

export async function deleteTimeEntry(entryId: number): Promise<{ status: number }> {
  const { status } = await apiDelete(`/bo/api/deductions/time/${entryId}`);
  return { status };
}

export function getTimeEntriesExportUrl(params?: { date_from?: string; date_to?: string }): string {
  const sp = new URLSearchParams();
  if (params?.date_from) sp.set("date_from", params.date_from);
  if (params?.date_to) sp.set("date_to", params.date_to);
  return `${apiBaseUrl()}/bo/api/deductions/time/export.csv${sp.toString() ? `?${sp.toString()}` : ""}`;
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
  const qs = sp.toString();
  const { status, data } = await apiGet<MileageEntriesResponse>(`/bo/api/deductions/mileage${qs ? `?${qs}` : ""}`);
  return { status, data };
}

export async function createMileageEntry(body: {
  date: string;
  km: number | string;
  description?: string;
  purpose?: string;
}): Promise<{ status: number; data: MileageEntryItem | null }> {
  const { status, data } = await apiPost<MileageEntryItem>("/bo/api/deductions/mileage/create", body);
  return { status, data };
}

export async function deleteMileageEntry(entryId: number): Promise<{ status: number }> {
  const { status } = await apiDelete(`/bo/api/deductions/mileage/${entryId}`);
  return { status };
}

export function getMileageEntriesExportUrl(params?: { date_from?: string; date_to?: string }): string {
  const sp = new URLSearchParams();
  if (params?.date_from) sp.set("date_from", params.date_from);
  if (params?.date_to) sp.set("date_to", params.date_to);
  return `${apiBaseUrl()}/bo/api/deductions/mileage/export.csv${sp.toString() ? `?${sp.toString()}` : ""}`;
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
  const qs = sp.toString();
  const { status, data } = await apiGet<BankTransactionsResponse>(`/bo/api/bank/transactions${qs ? `?${qs}` : ""}`);
  return { status, data };
}

export async function importBankTransactionsCsv(file: File): Promise<{
  status: number;
  data: { created: number; errors: string[] } | null;
}> {
  const formData = new FormData();
  formData.append("file", file);
  const { status, data } = await apiPostFormData<{ created: number; errors: string[] }>(
    "/bo/api/bank/transactions/import",
    formData
  );
  return { status, data };
}

export async function patchBankTransaction(
  transactionId: number,
  body: { order_id?: number | null; purchase_id?: number | null }
): Promise<{ status: number; data: BankTransactionItem | null }> {
  const { status, data } = await apiPatch<BankTransactionItem>(
    `/bo/api/bank/transactions/${transactionId}`,
    body
  );
  return { status, data };
}

export type OrderDocumentsResponse = { results: OrderDocumentItem[] };

export async function getOrderDocuments(orderId: number): Promise<{
  status: number;
  data: OrderDocumentsResponse | null;
}> {
  const { status, data } = await apiGet<OrderDocumentsResponse | { error?: string }>(
    `/bo/api/orders/${orderId}/documents`
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as OrderDocumentsResponse };
}

export async function uploadOrderDocument(
  orderId: number,
  file: File,
  kind?: string
): Promise<{ status: number; data: OrderDocumentItem | null }> {
  const formData = new FormData();
  formData.append("file", file);
  if (kind) formData.append("kind", kind);
  const { status, data } = await apiPostFormData<OrderDocumentItem | { detail?: string }>(
    `/bo/api/orders/${orderId}/documents/upload`,
    formData
  );
  if (status !== 201 || !data || "detail" in data) return { status, data: null };
  return { status, data: data as OrderDocumentItem };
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
  const { status, data } = await apiGetWithParams<OrdersSummaryResponse | { error?: string }>(
    "/bo/api/pages/orders/summary",
    {
      range: params.range,
      compare: params.compare ? "1" : undefined,
      status: params.status,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as OrdersSummaryResponse };
}

// =====================================================
// PRODUCTS API — re-export canonical types from products.ts
// =====================================================

import type { ProductListItem, ProductsListResponse } from "@/bo/lib/products";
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
  const { status, data } = await apiGetWithParams<ProductsListResponse | { error?: string }>(
    "/bo/api/products",
    {
      q: params.q,
      is_active: params.is_active,
      archived: params.archived,
      ordering: params.ordering,
      page: params.page,
      page_size: params.page_size,
      date_from: params.date_from,
      date_to: params.date_to,
      range: params.range,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductsListResponse };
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
  const { status, data } = await apiGet<ProductDetailResponse | { error?: string }>(
    `/bo/api/products/${productId}`
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductDetailResponse };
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
  const { status, data } = await apiPatch<ProductDetailResponse | { error?: string }>(
    `/bo/api/products/${productId}`,
    updates
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductDetailResponse };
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
  const { status, data } = await apiGetWithParams<ProductsSummaryResponse | { error?: string }>(
    "/bo/api/pages/products/summary",
    { range: params.range }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as ProductsSummaryResponse };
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
  const { status, data } = await apiGetWithParams<CustomersListResponse | { error?: string }>(
    "/bo/api/customers",
    {
      q: params.q,
      user_type: params.user_type,
      is_member: params.is_member,
      page: params.page,
      date_from: params.date_from,
      date_to: params.date_to,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as CustomersListResponse };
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
  const { status, data } = await apiGet<CustomerDetailResponse | { error?: string }>(
    `/bo/api/customers/${emailKey}`
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as CustomerDetailResponse };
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
  const { status, data } = await apiGetWithParams<CustomersSummaryResponse | { error?: string }>(
    "/bo/api/pages/customers/summary",
    {
      date_from: params.date_from,
      date_to: params.date_to,
      compare: params.compare ? "1" : undefined,
    }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as CustomersSummaryResponse };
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
  const { status: s, data } = await apiPost<BulkStatusUpdateResponse | { error?: string }>(
    "/bo/api/orders/bulk-status",
    { order_ids: orderIds, status }
  );
  if (s !== 200 && s !== 207) return { status: s, data: null };
  if (!data || "error" in data) return { status: s, data: null };
  return { status: s, data: data as BulkStatusUpdateResponse };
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
  const blobParams = {
    date_from: params.date_from,
    date_to: params.date_to,
    status: params.status,
    q: params.q,
    min_total: params.min_total,
    max_total: params.max_total,
    country: params.country,
    user_type: params.user_type,
    ordering: params.ordering,
  };

  const res = await apiGetBlob("/bo/api/orders/export.csv", blobParams);

  if (!res.ok) {
    throw new Error(`Export failed: ${res.status} ${res.statusText}`);
  }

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
  const { status, data } = await apiGetWithParams<DiscountsSummaryResponse | { error?: string }>(
    "/bo/api/pages/discounts/summary",
    { range: params.range }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as DiscountsSummaryResponse };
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
  const { status, data } = await apiGetWithParams<FinanceSummaryResponse | { error?: string }>(
    "/bo/api/pages/finance/summary",
    { range: params.range }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as FinanceSummaryResponse };
}

/** Phase 3: Analytics/BI data feed — combined KPIs for export. */
export async function getAnalyticsFeed(params: {
  date_from: string;
  date_to: string;
}): Promise<{ status: number; data: Record<string, unknown> | null }> {
  const { status, data } = await apiGetWithParams<Record<string, unknown> | { error?: string }>(
    "/bo/api/analytics/feed",
    { date_from: params.date_from, date_to: params.date_to }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as Record<string, unknown> };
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
  const { status, data } = await apiGet<CompanySettingsResponse | { error?: string }>(
    "/bo/api/settings/company"
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as CompanySettingsResponse };
}

export async function patchCompanySettings(payload: {
  company_name?: string;
  company_address?: string;
  vat_number?: string;
}): Promise<{ status: number; data: CompanySettingsResponse | null }> {
  const { status, data } = await apiPatch<CompanySettingsResponse | { error?: string }>(
    "/bo/api/settings/company/",
    payload
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as CompanySettingsResponse };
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
  const { status, data } = await apiGetWithParams<FinanceLedgerSummaryResponse | { error?: string }>(
    "/bo/api/pages/finance/ledger-summary",
    { range: params.range }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as FinanceLedgerSummaryResponse };
}

export type ReceivablesItem = { id: number; created_at: string; email: string; shipping_name: string; total_cents: number };
export type OrdersReceivablesResponse = { results: ReceivablesItem[]; total_due_cents: number; count: number };

export async function getOrdersReceivables(): Promise<{ status: number; data: OrdersReceivablesResponse | null }> {
  const { status, data } = await apiGet<OrdersReceivablesResponse | { error?: string }>(
    "/bo/api/orders/receivables"
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as OrdersReceivablesResponse };
}

export async function getFinanceVatSummary(params: {
  range?: string;
  start_date?: string;
  end_date?: string;
}): Promise<{ status: number; data: FinanceVatSummaryResponse | null }> {
  const { status, data } = await apiGetWithParams<FinanceVatSummaryResponse | { error?: string }>(
    "/bo/api/pages/finance/vat-summary",
    { range: params.range, start_date: params.start_date, end_date: params.end_date }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as FinanceVatSummaryResponse };
}

export async function getTaxCalendar(params?: { days_ahead?: number }): Promise<{
  status: number;
  data: { results: TaxDeadlineItem[] } | null;
}> {
  const { status, data } = await apiGetWithParams<{ results: TaxDeadlineItem[] }>(
    "/bo/api/pages/tax/calendar",
    { days_ahead: params?.days_ahead }
  );
  return { status, data };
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
  const { status, data } = await apiGet<{ results: PayrollEmployeeItem[] }>("/bo/api/payroll/employees");
  return { status, data };
}

export async function createPayrollEmployee(payload: { name: string; identifier?: string }): Promise<{ status: number; data: PayrollEmployeeItem | null }> {
  const { status, data } = await apiPost<PayrollEmployeeItem>("/bo/api/payroll/employees/create", payload);
  return { status, data };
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
  const { status, data } = await apiGet<{ results: PayrollPaymentItem[] }>(`/bo/api/payroll/payments${qs ? `?${qs}` : ""}`);
  return { status, data };
}

export async function createPayrollPayment(payload: {
  employee_id: number;
  payment_date: string;
  gross_amount_cents: number;
  note?: string;
}): Promise<{ status: number; data: PayrollPaymentItem | null }> {
  const { status, data } = await apiPost<PayrollPaymentItem>("/bo/api/payroll/payments/create", payload);
  return { status, data };
}

/** URL to download VAT report CSV (open in new tab or use as link href). */
export function getFinanceVatExportUrl(params: { range?: string; start_date?: string; end_date?: string }): string {
  const searchParams = new URLSearchParams();
  if (params.range) searchParams.set("range", params.range);
  if (params.start_date) searchParams.set("start_date", params.start_date);
  if (params.end_date) searchParams.set("end_date", params.end_date);
  return `${apiBaseUrl()}/bo/api/pages/finance/vat-export.csv?${searchParams.toString()}`;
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
  const { status, data } = await apiGet<PurchasesListResponse>(`/bo/api/purchases?${searchParams.toString()}`);
  return { status, data };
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
  const { status, data } = await apiPost<PurchaseListItem>("/bo/api/purchases", payload);
  return { status, data };
}

export async function getPurchaseDetail(purchaseId: number): Promise<{ status: number; data: PurchaseListItem | null }> {
  const { status, data } = await apiGet<PurchaseListItem>(`/bo/api/purchases/${purchaseId}`);
  return { status, data };
}

export async function updatePurchase(
  purchaseId: number,
  payload: Partial<PurchaseListItem>
): Promise<{ status: number; data: PurchaseListItem | null }> {
  const { status, data } = await apiPatch<PurchaseListItem>(`/bo/api/purchases/${purchaseId}`, payload);
  return { status, data };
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
  const { status, data } = await apiGet<{ results: OrderDocumentItem[] }>(`/bo/api/purchases/${purchaseId}/documents`);
  return { status, data };
}

export async function uploadPurchaseDocument(
  purchaseId: number,
  file: File,
  kind?: string
): Promise<{ status: number; data: OrderDocumentItem | null }> {
  const formData = new FormData();
  formData.append("file", file);
  if (kind) formData.append("kind", kind);
  const { status, data } = await apiPostFormData<OrderDocumentItem | { detail?: string }>(
    `/bo/api/purchases/${purchaseId}/documents/upload`,
    formData
  );
  return { status, data: (data && !("detail" in data) ? data : null) as OrderDocumentItem | null };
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
  const { status, data } = await apiGetWithParams<DashboardRecentOrdersResponse | { error?: string }>(
    "/bo/api/pages/dashboard/recent-orders",
    { limit: params?.limit }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as DashboardRecentOrdersResponse };
}

export async function getDashboardRecentActivity(params?: { limit?: number }): Promise<{
  status: number;
  data: DashboardRecentActivityResponse | null;
}> {
  const { status, data } = await apiGetWithParams<DashboardRecentActivityResponse | { error?: string }>(
    "/bo/api/pages/dashboard/recent-activity",
    { limit: params?.limit }
  );
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as DashboardRecentActivityResponse };
}
