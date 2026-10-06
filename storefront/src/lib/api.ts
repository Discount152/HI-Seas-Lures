/**
 * Storefront API client. Uses Workers API (NEXT_PUBLIC_API_URL or /p proxy).
 */
import { apiBaseUrl } from "./urls";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type ProductVariant = {
  id: number;
  color_name: string;
  color_hex: string;
  image_url: string;
  is_default: boolean;
};

/** Minimal product shape for ProductCard (wishlist, recommendations, etc.) */
export type ProductCardProduct = {
  id: number;
  name: string;
  slug: string;
  image_url: string;
  price_formatted: string;
  wholesale_price_formatted?: string;
  is_limited_drop?: boolean;
  available_quantity?: number | null;
};

export type Product = ProductCardProduct & {
  description: string;
  price_cents: number;
  weight_grams: number;
  is_active: boolean;
  limited_drop_released_at: string | null;
  created_at: string;
  // detail-only:
  images?: ProductImage[];
  category?: Category | null;
  related?: Product[];
  variants?: ProductVariant[];
  review_rating_avg?: number | null;
  review_count?: number;
  /** B2B: when user is in a customer group with tiered pricing */
  tiered_prices?: { min_quantity: number; price_cents: number }[];
  wholesale_price_cents?: number;
  wholesale_price_formatted?: string;
  is_subscription?: boolean;
  /** From API when include_stock=true. null = no StockLevel for "main" yet → treat as out of stock. */
  available_quantity?: number | null;
  /** Homepage: previously available product surfaced as sold out */
  is_home_fallback?: boolean;
};

/**
 * Out of stock when available_quantity is explicitly 0 or less.
 * When null (no StockLevel), we allow add so testing works without inventory setup.
 */
export function isOutOfStock(product: { available_quantity?: number | null }): boolean {
  const q = product.available_quantity;
  return q != null && q <= 0;
}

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
  // when line is for a specific variant
  variant_id?: number;
  variant_display_name?: string;
  variant_image_url?: string;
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
  customer_group?: { id: number; name: string; slug: string } | null;
};

export type ProfileData = {
  email: string;
  phone: string;
  shipping_name: string;
  shipping_street: string;
  shipping_city: string;
  shipping_state: string;
  shipping_postcode: string;
  shipping_country: string;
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
    id: number;
    product_name: string;
    quantity: number;
    unit_price_cents: number;
    line_total_cents: number;
  }[];
};

export type ReturnItemSummary = {
  order_item_id: number;
  product_name: string;
  quantity: number;
};

export type ReturnSummary = {
  id: number;
  order_id: number;
  status: string;
  reason: string;
  rma_number: string;
  created_at: string;
  updated_at: string;
  items: ReturnItemSummary[];
};

export type HomeData = {
  featured: Product[];
  limited_drop_product: Product | null;
  highlights_new: Product[];
  highlights_limited: Product[];
  highlights_best_sellers: Product[];
  /** Server-resolved Current Pour section (up to 3, with fallback) */
  current_pour: Product[];
  /** Server-resolved Latest Pour rail (up to 8, with fallback) */
  latest_pour: Product[];
  shapes: Shape[];
  free_shipping_threshold_cents: number;
  free_shipping_threshold_formatted: string | null;
  show_limited_drop: boolean;
};

export type FeatureFlags = {
  pdp_variants: boolean;
  multi_carrier: boolean;
  b2b_prices: boolean;
  returns_portal: boolean;
  wishlist: boolean;
  multi_currency?: boolean;
};

export type StoreConfig = {
  shapes: Shape[];
  categories: Category[];
  free_shipping_threshold_cents: number;
  free_shipping_threshold_formatted: string | null;
  show_limited_drop: boolean;
  feature_flags?: FeatureFlags;
  /** Phase 3: when FEATURE_MULTI_CURRENCY is on */
  supported_currencies?: string[];
  default_currency?: string;
  exchange_rates_eur?: Record<string, number>;
  /** Site image slots (hero, logo, trustbar) — URLs and optional crop/position from backoffice */
  site_images?: Record<string, { url: string; object_position?: string }>;
};

// ---------------------------------------------------------------------------
// Fetch helpers
// ---------------------------------------------------------------------------

let authTokenGetter: (() => Promise<string | null>) | null = null;

/** Set by AuthProvider. Used to add Authorization header for authenticated API calls. */
export function setAuthTokenGetter(getter: (() => Promise<string | null>) | null) {
  authTokenGetter = getter;
}

async function authHeaders(extra?: Record<string, string>): Promise<Record<string, string>> {
  const h: Record<string, string> = {
    Accept: "application/json",
    "X-Requested-With": "XMLHttpRequest",
    ...extra,
  };
  const token = authTokenGetter ? await authTokenGetter() : null;
  if (token) h["Authorization"] = `Bearer ${token}`;
  return h;
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    credentials: "include",
    headers: await authHeaders(),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function post<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    method: "POST",
    credentials: "include",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function postForm<T>(path: string, formData: FormData): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    method: "POST",
    credentials: "include",
    headers: await authHeaders(),
    body: formData,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

async function patch<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${apiBaseUrl()}${path}`, {
    method: "PATCH",
    credentials: "include",
    headers: await authHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

/** POST to storefront's own API (same-origin). Used for signup to avoid CORS. */
async function postToApp<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(path, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    const msg = err.detail || err.error || res.statusText;
    throw new Error(msg);
  }
  return res.json();
}

// ---------------------------------------------------------------------------
// API functions
// ---------------------------------------------------------------------------

// Store config — always fetch fresh so site image URLs (with cache-busting) are up to date after backoffice uploads
export async function fetchConfig(): Promise<StoreConfig> {
  const res = await fetch(`${apiBaseUrl()}/api/config/`, {
    credentials: "include",
    headers: await authHeaders(),
    cache: "no-store",
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

/** Storefront copy (headings, CTAs). Returns {} on failure so UI can use fallbacks. */
export type StorefrontCopyMap = Record<string, string>;
export async function fetchStorefrontCopy(params?: { area?: string; locale?: string; easter?: boolean }): Promise<StorefrontCopyMap> {
  const search = new URLSearchParams();
  if (params?.area) search.set("area", params.area);
  if (params?.locale) search.set("locale", params.locale);
  if (params?.easter === true) search.set("easter", "1");
  const qs = search.toString();
  const path = qs ? `/api/storefront-copy/?${qs}` : "/api/storefront-copy/";
  try {
    return await get<StorefrontCopyMap>(path);
  } catch {
    return {};
  }
}

/** Easter splash config (message, image URL, duration). */
export type EasterSplashConfig = {
  message: string;
  imageUrl: string | null;
  durationSeconds: number;
};

export async function fetchEasterSplash(): Promise<EasterSplashConfig> {
  try {
    const data = await get<EasterSplashConfig>("/api/easter-splash");
    return {
      message: data?.message ?? "",
      imageUrl: data?.imageUrl ?? null,
      durationSeconds: Math.max(1, Math.min(60, Number(data?.durationSeconds) ?? 6)),
    };
  } catch {
    return { message: "", imageUrl: null, durationSeconds: 6 };
  }
}

/** Stories page content blocks (text, image, video). */
export type StoriesBlock = {
  id: number;
  type: "text" | "image" | "video";
  content: string;
  image_url: string | null;
  sort_order: number;
};

export async function fetchStoriesBlocks(): Promise<StoriesBlock[]> {
  try {
    const data = await get<{ blocks: StoriesBlock[] }>("/api/stories-blocks");
    return data?.blocks ?? [];
  } catch {
    return [];
  }
}

// Home
export const fetchHome = () => get<HomeData>("/api/home/");

// Products
export function fetchProducts(params?: Record<string, string>) {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return get<PaginatedResponse<Product>>(`/api/products/${qs}`);
}

export function fetchProduct(slug: string, options?: { currency?: string }) {
  const path = options?.currency
    ? `/api/products/${encodeURIComponent(slug)}/?currency=${encodeURIComponent(options.currency)}`
    : `/api/products/${encodeURIComponent(slug)}/`;
  return get<Product & { images: ProductImage[]; category: Category | null; related: Product[] }>(path);
}

export type ProductReview = {
  id: number;
  user_display: string;
  rating: number;
  title: string;
  body: string;
  created_at: string;
};

export type ProductReviewsResponse = {
  reviews: ProductReview[];
  page: number;
  num_pages: number;
  count: number;
  has_next: boolean;
  has_previous: boolean;
};

export const fetchProductReviews = (slug: string, page = 1) =>
  get<ProductReviewsResponse>(`/api/products/${encodeURIComponent(slug)}/reviews/?page=${page}`);

export type CreateReviewPayload = { product_slug: string; rating: number; title?: string; body?: string };

export function createReview(payload: CreateReviewPayload) {
  return post<{
    id: number;
    rating: number;
    title: string;
    body: string;
    status: string;
    created_at: string;
    message: string;
  }>("/api/reviews/create/", payload);
}

// Builder results (water type + species + depth/current)
export function fetchBuilderResults(params: {
  water_type: string;
  species: string[];
  depth_current: string[];
}) {
  const qs = new URLSearchParams({
    water_type: params.water_type,
    species: params.species.join(","),
    depth_current: params.depth_current.join(","),
  }).toString();
  return get<PaginatedResponse<Product>>(`/api/builder/results/?${qs}`);
}

// Tags (shop sidebar filters)
export type TagsByCategory = Record<string, { slug: string; name: string }[]>;

export const fetchTags = () =>
  get<{ tags: TagsByCategory }>("/api/tags/");

// Categories
export const fetchCategories = () =>
  get<{ categories: Category[] }>("/api/categories/");

export const fetchCategory = (slug: string) =>
  get<{ category: Category; products: Product[] }>(`/api/categories/${slug}/`);

/** You-may-like: optional productId or slug for related products; no arg = curated (e.g. best sellers). */
export function fetchRecommendations(options?: { productId?: number; slug?: string; limit?: number }) {
  const params = new URLSearchParams();
  if (options?.productId != null) params.set("product_id", String(options.productId));
  if (options?.slug) params.set("slug", options.slug);
  if (options?.limit != null) params.set("limit", String(options.limit));
  const qs = params.toString();
  const path = qs ? `/api/recommendations/?${qs}` : "/api/recommendations/";
  return get<{ results: Product[] }>(path);
}

// Search
export const fetchSearch = (query: string) =>
  get<{ results: Product[]; query: string; exact_match?: boolean; redirect_slug?: string }>(
    `/api/search/?q=${encodeURIComponent(query)}`
  );

export type SearchSuggestion = { type: string; slug: string; name: string };

export const fetchSearchSuggest = (query: string, limit = 5) =>
  get<{ suggestions: SearchSuggestion[] }>(
    `/api/search/suggest/?q=${encodeURIComponent(query)}&limit=${limit}`
  );

// Limited drops
export function fetchLimitedDrops(params?: Record<string, string>) {
  const qs = params ? "?" + new URLSearchParams(params).toString() : "";
  return get<PaginatedResponse<Product> & { sort: string }>(`/api/limited-drops/${qs}`);
}

// Cart
export const fetchCart = () => get<CartData>("/cart/data/");

export function applyCoupon(code: string) {
  return post<{ success: boolean; code: string; discountCents: number }>("/cart/apply-coupon/", { code });
}

export function removeCoupon() {
  return post<{ success: boolean }>("/cart/remove-coupon/", {});
}

export function addToCart(productId: number, qty: number = 1, variantId?: number) {
  const body: { qty: number; variant_id?: number } = { qty };
  if (variantId != null) body.variant_id = variantId;
  return post<CartData>(`/cart/add/${productId}/`, body);
}

export function updateCartItem(productId: number, qty: number, variantId?: number) {
  const form = new FormData();
  form.append("qty", String(qty));
  if (variantId != null) form.append("variant_id", String(variantId));
  return postForm<CartData>(`/cart/update/${productId}/`, form);
}

export function removeCartItem(productId: number, variantId?: number) {
  const fd = new FormData();
  if (variantId != null) fd.append("variant_id", String(variantId));
  return postForm<CartData>(`/cart/remove/${productId}/`, fd);
}

/** Clear cart after payment succeeded. Call from checkout success page. */
export function clearCartAfterPaid(paymentIntentId: string) {
  return post<{ success: boolean; message?: string }>("/cart/clear-after-paid/", { paymentIntentId });
}

export type ShippingOption = {
  carrier: string;
  label: string;
  price_cents: number;
  eta_days: number | null;
};

export type EstimateShippingResponse = {
  success: boolean;
  postcode?: string;
  shipping_cents?: number;
  shipping_formatted?: string;
  shipping_description?: string;
  subtotal_cents?: number;
  total_cents?: number;
  total_formatted?: string;
  options?: ShippingOption[];
  error?: string;
};

export const estimateShipping = (postcode: string, country: string) =>
  post<EstimateShippingResponse>("/cart/estimate-shipping/", { postcode, country });

// Checkout
export const initPaymentIntent = () =>
  post<{
    clientSecret: string;
    paymentIntentId: string;
    discountCents: number;
    isMember: boolean;
    taxCents?: number;
    appliedCouponCode?: string;
    customerSessionClientSecret?: string;
  }>("/checkout/init-payment/", {});

export const updatePaymentIntent = (data: {
  paymentIntentId: string;
  postcode: string;
  country: string;
  shipping_cents?: number;
}) =>
  post<{ success: boolean; total_cents: number }>("/checkout/update-payment/", data);

export type AddressSuggestion = {
  shipping_street?: string;
  shipping_city?: string;
  shipping_postcode?: string;
  shipping_country?: string;
  shipping_state?: string;
};

export const validateAddress = (data: {
  shipping_street?: string;
  shipping_city?: string;
  postcode?: string;
  country?: string;
  shipping_state?: string;
}) =>
  post<{ suggested: AddressSuggestion | null }>("/checkout/validate-address/", data);

export const createOrder = (data: {
  paymentIntentId: string;
  email: string;
  phone: string;
  shipping_name: string;
  shipping_street: string;
  shipping_city: string;
  shipping_state?: string;
  postcode: string;
  country: string;
}) => post<{ orderId: number }>("/checkout/create-order/", data);

export const subscribeNewsletter = (email: string) =>
  post<{ success: boolean; message?: string }>("/api/newsletter/subscribe/", { email });

// Subscriptions (Phase 3)
export type SubscriptionSummary = {
  id: number;
  product_id: number;
  product_name: string;
  product_slug: string;
  status: string;
  quantity: number;
  current_period_end: string | null;
  created_at: string;
};
export const fetchSubscriptions = () =>
  get<{ subscriptions: SubscriptionSummary[] }>("/api/subscriptions/");
export const createSubscription = (productId: number, quantity = 1) =>
  post<{ id: number; product_id: number; status: string; quantity: number; message?: string }>(
    "/api/subscriptions/create/",
    { product_id: productId, quantity }
  );

// Blog
export type BlogPostSummary = { id: number; title: string; slug: string; excerpt: string; published_at: string | null };
export type BlogPostDetail = BlogPostSummary & { body: string; updated_at: string };
export const fetchBlogPosts = (page = 1) =>
  get<{ posts: BlogPostSummary[]; page: number; num_pages: number; count: number }>(`/api/blog/?page=${page}`);
export const fetchBlogPost = (slug: string) =>
  get<BlogPostDetail>(`/api/blog/${encodeURIComponent(slug)}/`);

// Auth
export const fetchMe = () =>
  get<{ is_authenticated: boolean; user: AuthUser | null }>("/api/auth/me/");

export const loginUser = (email: string, password: string) =>
  post<{ success: boolean; user: AuthUser }>("/api/auth/login/", { email, password });

export const logoutUser = () =>
  post<{ success: boolean }>("/api/auth/logout/", {});

/** Signup via storefront API route (same-origin) to avoid CORS. */
export const signupUser = (email: string, password: string, password_confirm: string) =>
  postToApp<{ success: boolean; user: AuthUser }>("/api/signup", {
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

export type Notification = {
  id: number;
  type: string;
  message: string;
  payload: { product_id?: number; product_name?: string; product_slug?: string } | null;
  read_at: string | null;
  created_at: string | null;
};

export const fetchNotifications = () =>
  get<{ notifications: Notification[] }>("/api/profile/notifications");

export const markNotificationRead = (id: number) =>
  patch<{ success: boolean }>(`/api/notifications/${id}/read`, {});

// Orders
export const fetchOrders = () => get<{ orders: OrderSummary[] }>("/api/orders/");

// Returns (RMA)
export const fetchReturns = (params?: { page?: number }) => {
  const qs = params?.page ? `?page=${params.page}` : "";
  return get<{ returns: ReturnSummary[]; page: number; num_pages: number; count: number }>(`/api/returns/${qs}`);
};

export const fetchReturnDetail = (id: number) => get<ReturnSummary>(`/api/returns/${id}/`);

export const createReturn = (data: { order_id: number; reason: string; items: { order_item_id: number; quantity: number }[] }) =>
  post<{ id: number; rma_number: string; status: string }>("/api/returns/create/", data);

// Wishlist
export const fetchWishlist = () =>
  get<{ product_ids: number[]; products: Product[] }>("/api/wishlist/");

export const addToWishlist = (productId: number) =>
  post<{ success: boolean; product_id: number }>(`/api/wishlist/add/${productId}/`, {});

export const removeFromWishlist = (productId: number) =>
  post<{ success: boolean }>(`/api/wishlist/remove/${productId}/`, {});

// Staff ticket (cross-app SSO for back office)
export async function fetchStaffTicket(): Promise<string | null> {
  try {
    const data = await post<{ ticket: string }>("/api/auth/staff-ticket", {});
    return data.ticket || null;
  } catch {
    return null;
  }
}
