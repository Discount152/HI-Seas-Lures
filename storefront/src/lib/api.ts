/**
 * Storefront API client.
 * All requests go to Django at NEXT_PUBLIC_DJANGO_BASE_URL (default http://localhost:8000).
 */
import { djangoBaseUrl, getCsrfToken } from "./django";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProductVariant = {
  id: number;
  color_name: string;
  color_hex?: string;
  image_url: string;
  is_default: boolean;
};

export type Product = {
  id: number;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  price_formatted: string;
  weight_grams: number;
  is_active: boolean;
  is_limited_drop: boolean;
  limited_drop_released_at: string | null;
  image_url: string;
  created_at: string;
  // limited-drops and other endpoints that include stock:
  available_quantity?: number | null;
  // detail-only:
  images?: ProductImage[];
  category?: Category | null;
  related?: Product[];
  // builder results:
  variants?: ProductVariant[];
};

export type ProductImage = {
  id?: number;
  url: string;
  alt: string;
  sort_order?: number;
  is_primary?: boolean;
};

export type Category = {
  slug: string;
  name: string;
  keywords: string[];
};

export type Shape = {
  slug: string;
  name: string;
  tagline: string;
  tags: string[];
};

export type PaginatedResponse<T> = {
  results: T[];
  page: number;
  num_pages: number;
  count: number;
  has_next: boolean;
  has_previous: boolean;
  best_sellers_has_sales?: boolean;
};

export type CartItem = {
  id: number;
  name: string;
  slug: string;
  price_cents: number;
  price_formatted: string;
  quantity: number;
  line_total_cents: number;
  line_total_formatted: string;
  image_url: string;
  weight_grams: number;
};

export type CartData = {
  items: CartItem[];
  item_count: number;
  subtotal_cents: number;
  subtotal_formatted: string;
  total_weight_grams: number;
  free_shipping_remaining_cents: number | null;
  free_shipping_remaining_formatted: string | null;
  free_shipping_threshold_cents: number;
};

export type AuthUser = {
  id: number;
  email: string;
  is_member: boolean;
  is_staff: boolean;
  is_superuser: boolean;
};

export type ProfileData = {
  email: string;
  phone: string;
  shipping_name: string;
  shipping_street: string;
  shipping_city: string;
  shipping_postcode: string;
  is_member: boolean;
};

export type OrderSummary = {
  id: number;
  status: string;
  created_at: string;
  email: string;
  subtotal_cents: number;
  discount_cents: number;
  shipping_cents: number;
  total_cents: number;
  total_formatted: string;
  items: {
    product_name: string;
    quantity: number;
    unit_price_cents: number;
    line_total_cents: number;
  }[];
};

export type HomeData = {
  featured: Product[];
  limited_drop_product: Product | null;
  shapes: Shape[];
  free_shipping_threshold_cents: number;
  free_shipping_threshold_formatted: string | null;
  show_limited_drop: boolean;
};

export type StoreConfig = {
  shapes: Shape[];
  categories: Category[];
  free_shipping_threshold_cents: number;
  free_shipping_threshold_formatted: string | null;
  show_limited_drop: boolean;
};

// ---------------------------------------------------------------------------
// Fetch helpers
// ---------------------------------------------------------------------------

function headers(extra?: Record<string, string>): Record<string, string> {
  const h: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...extra,
  };
  const csrf = getCsrfToken();
  if (csrf) h["X-CSRFToken"] = csrf;
  return h;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${djangoBaseUrl()}${path}`, {
    credentials: "include",
    headers: headers(),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function getOptional<T>(path: string): Promise<T | null> {
  const res = await fetch(`${djangoBaseUrl()}${path}`, {
    credentials: "include",
    headers: headers(),
  });
  if (!res.ok) return null;
  return res.json();
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${djangoBaseUrl()}${path}`, {
    method: "POST",
    credentials: "include",
    headers: headers({ "Content-Type": "application/json" }),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function postForm<T>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(`${djangoBaseUrl()}${path}`, {
    method: "POST",
    credentials: "include",
    headers: headers(),
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function patch<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${djangoBaseUrl()}${path}`, {
    method: "PATCH",
    credentials: "include",
    headers: headers({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

// Store config
export const fetchConfig = () => get<StoreConfig>("/api/config/");

// Home
export const fetchHome = () => get<HomeData>("/api/home/");

// Highlights row (optional fetchers; return null on 404 / non-ok)
export async function fetchNewArrivals(): Promise<Product[] | null> {
  const data = await getOptional<Product[] | { results: Product[] }>("/api/new-arrivals/");
  if (!data) return null;
  return Array.isArray(data) ? data : data.results ?? null;
}

export async function fetchLimitedDropsList(): Promise<Product[] | null> {
  const data = await getOptional<{ results: Product[] } | Product[]>("/api/limited-drops/");
  if (!data) return null;
  return Array.isArray(data) ? data : data.results ?? null;
}

export async function fetchBestSellers(): Promise<Product[] | null> {
  const data = await getOptional<Product[] | { results: Product[] }>("/api/best-sellers/");
  if (!data) return null;
  return Array.isArray(data) ? data : data.results ?? null;
}

// Products
export function fetchProducts(params?: Record<string, string>) {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return get<PaginatedResponse<Product>>(`/api/products/${qs}`);
}

export const fetchProduct = (slug: string) =>
  get<Product & { images: ProductImage[]; category: Category | null; related: Product[] }>(
    `/api/products/${slug}/`
  );

// Categories
export const fetchCategories = () =>
  get<{ categories: Category[] }>("/api/categories/");

export const fetchCategory = (slug: string) =>
  get<{ category: Category; products: Product[] }>(`/api/categories/${slug}/`);

// Tags (shop sidebar filters)
export type TagsByCategory = Record<string, { slug: string; name: string }[]>;

export const fetchTags = () =>
  get<{ tags: TagsByCategory }>("/api/tags/");

// Search
export const fetchSearch = (query: string) =>
  get<{ results: Product[]; query: string; exact_match?: boolean; redirect_slug?: string }>(
    `/api/search/?q=${encodeURIComponent(query)}`
  );

// Builder results
export function fetchBuilderResults(params: {
  water_type: string;
  species: string[];
  depth_current: string[];
}) {
  const qs = new URLSearchParams({
    water_type: params.water_type,
    species: params.species.join(","),
    depth_current: params.depth_current.join(","),
  });
  return get<PaginatedResponse<Product>>(`/api/builder/results/?${qs.toString()}`);
}

// Limited drops
export function fetchLimitedDrops(params?: Record<string, string>) {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return get<PaginatedResponse<Product> & { sort: string }>(`/api/limited-drops/${qs}`);
}

// Cart
export const fetchCart = () => get<CartData>("/cart/data/");

export function addToCart(productId: number, qty: number = 1) {
  const form = new FormData();
  form.append("qty", String(qty));
  return postForm<CartData>(`/cart/add/${productId}/`, form);
}

export function updateCartItem(productId: number, qty: number) {
  const form = new FormData();
  form.append("qty", String(qty));
  return postForm<CartData>(`/cart/update/${productId}/`, form);
}

export function removeCartItem(productId: number) {
  // Need to send as POST with CSRF
  const fd = new FormData();
  return postForm<CartData>(`/cart/remove/${productId}/`, fd);
}

export const estimateShipping = (postcode: string) =>
  post<{
    success: boolean;
    postcode?: string;
    shipping_cents?: number;
    shipping_formatted?: string;
    shipping_description?: string;
    subtotal_cents?: number;
    total_cents?: number;
    total_formatted?: string;
    error?: string;
  }>("/cart/estimate-shipping/", { postcode });

// Checkout
export const initPaymentIntent = () =>
  post<{
    clientSecret: string;
    paymentIntentId: string;
    discountCents: number;
    isMember: boolean;
    customerSessionClientSecret?: string;
  }>("/checkout/init-payment/", {});

export const updatePaymentIntent = (postcode: string) =>
  post<{ success: boolean; total_cents: number }>("/checkout/update-payment/", { postcode });

export const createOrder = (data: {
  email: string;
  phone: string;
  shipping_name: string;
  shipping_street: string;
  shipping_city: string;
  postcode: string;
}) => post<{ orderId: number }>("/checkout/create-order/", data);

// Auth
export const fetchMe = () =>
  get<{ is_authenticated: boolean; user: AuthUser | null }>("/api/auth/me/");

export const loginUser = (email: string, password: string) =>
  post<{ success: boolean; user: AuthUser }>("/api/auth/login/", { email, password });

export const logoutUser = () =>
  post<{ success: boolean }>("/api/auth/logout/", {});

export const signupUser = (email: string, password: string, password_confirm: string) =>
  post<{ success: boolean; user: AuthUser }>("/api/auth/signup/", {
    email,
    password,
    password_confirm,
  });

export const requestPasswordReset = (email: string) =>
  post<{ success: boolean; message: string }>("/api/auth/password-reset/", { email });

// Profile
export const fetchProfile = () => get<ProfileData>("/api/profile/");

export const updateProfile = (data: Partial<ProfileData>) =>
  patch<ProfileData & { success: boolean }>("/api/profile/update/", data);

// Orders
export const fetchOrders = () => get<{ orders: OrderSummary[] }>("/api/orders/");
