/**
 * Promotions CRUD API client.
 */
import { apiGet, apiPost, apiPatch, apiDelete } from "@/bo/lib/api";

export type PromotionType = "percentage_discount" | "fixed_amount" | "free_shipping";
export type PromotionScopeType = "all" | "categories" | "custom_group";

export type Promotion = {
  id: number;
  name: string;
  code: string | null;
  type: PromotionType;
  percentage: number;
  amount_cents: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  scope_type: PromotionScopeType;
  category_slugs: string[];
  custom_group_name: string | null;
  product_ids: number[];
  created_at: string | null;
  updated_at: string | null;
};

export type PromotionCreatePayload = {
  name: string;
  code?: string;
  type?: PromotionType;
  percentage?: number;
  amount_cents?: number;
  start_date: string;
  end_date: string;
  is_active?: boolean;
  scope_type?: PromotionScopeType;
  category_slugs?: string[];
  custom_group_name?: string;
  product_ids?: number[];
};

export type PromotionUpdatePayload = Partial<PromotionCreatePayload>;

export type PromotionsListResponse = {
  results: Promotion[];
  count: number;
};

export async function listPromotions(): Promise<{ status: number; data: PromotionsListResponse | null }> {
  const { status, data } = await apiGet<PromotionsListResponse | { error?: string }>("/bo/api/promotions");
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as PromotionsListResponse };
}

export async function getPromotion(id: number): Promise<{ status: number; data: Promotion | null }> {
  const { status, data } = await apiGet<Promotion | { error?: string; detail?: string }>(`/bo/api/promotions/${id}`);
  if (status !== 200 || !data || "error" in data) return { status, data: null };
  return { status, data: data as Promotion };
}

export async function createPromotion(
  payload: PromotionCreatePayload
): Promise<{ status: number; data: Promotion | null; errorBody?: { detail?: string } }> {
  const { status, data } = await apiPost<Promotion | { detail?: string }>("/bo/api/promotions", payload);
  const ok = status >= 200 && status < 300;
  return {
    status,
    data: ok ? (data as Promotion) : null,
    errorBody: !ok ? (data as { detail?: string }) : undefined,
  };
}

export async function updatePromotion(
  id: number,
  payload: PromotionUpdatePayload
): Promise<{ status: number; data: Promotion | null; errorBody?: { detail?: string } }> {
  const { status, data } = await apiPatch<Promotion | { detail?: string }>(`/bo/api/promotions/${id}`, payload);
  const ok = status >= 200 && status < 300;
  return {
    status,
    data: ok ? (data as Promotion) : null,
    errorBody: !ok ? (data as { detail?: string }) : undefined,
  };
}

export async function deletePromotion(id: number): Promise<{ status: number; errorBody?: { detail?: string } }> {
  const { status, data } = await apiDelete(`/bo/api/promotions/${id}`);
  return {
    status,
    errorBody: status >= 400 ? (data as { detail?: string }) : undefined,
  };
}
