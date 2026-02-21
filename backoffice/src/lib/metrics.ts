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
