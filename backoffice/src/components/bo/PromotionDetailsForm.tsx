"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { ProductSelector } from "./ProductSelector";
import {
  createPromotion,
  updatePromotion,
  getPromotion,
  type PromotionCreatePayload,
  type PromotionScopeType,
  type PromotionType,
} from "@/lib/promotions";
import { STOREFRONT_CATEGORIES } from "@/lib/storefront-categories";
import { useCurrency } from "@/contexts/CurrencyContext";

type PromotionDetailsFormProps = {
  promotionId: number | null;
  onSave: () => void;
  onCancel: () => void;
};

const PROMO_TYPES: { value: PromotionType; label: string }[] = [
  { value: "percentage_discount", label: "Percentage Discount" },
  { value: "fixed_amount", label: "Fixed Amount" },
  { value: "free_shipping", label: "Free Shipping" },
];

const SCOPE_OPTIONS: { value: PromotionScopeType; label: string }[] = [
  { value: "all", label: "All categories" },
  { value: "categories", label: "Specific categories" },
  { value: "custom_group", label: "Custom product group" },
];

function formatDateForInput(d: string): string {
  if (!d) return "";
  const [y, m, day] = d.split("-");
  return `${y}-${m}-${day}`;
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

function addMonths(d: string, months: number): string {
  const t = new Date(d);
  t.setMonth(t.getMonth() + months);
  return t.toISOString().slice(0, 10);
}

export function PromotionDetailsForm({ promotionId, onSave, onCancel }: PromotionDetailsFormProps) {
  const { formatCents } = useCurrency();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState<PromotionType>("percentage_discount");
  const [percentage, setPercentage] = useState(0);
  const [amountCents, setAmountCents] = useState(0);
  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState(addMonths(todayStr(), 1));
  const [isActive, setIsActive] = useState(true);
  const [scopeType, setScopeType] = useState<PromotionScopeType>("all");
  const [categorySlugs, setCategorySlugs] = useState<string[]>([]);
  const [customGroupName, setCustomGroupName] = useState("");
  const [productIds, setProductIds] = useState<number[]>([]);

  const isEdit = promotionId != null;

  useEffect(() => {
    if (!promotionId) {
      setName("");
      setCode("");
      setType("percentage_discount");
      setPercentage(0);
      setAmountCents(0);
      setStartDate(todayStr());
      setEndDate(addMonths(todayStr(), 1));
      setIsActive(true);
      setScopeType("all");
      setCategorySlugs([]);
      setCustomGroupName("");
      setProductIds([]);
      setError(null);
      return;
    }
    setLoading(true);
    getPromotion(promotionId).then(({ data }) => {
      setLoading(false);
      if (data) {
        setName(data.name);
        setCode(data.code ?? "");
        setType(data.type);
        setPercentage(data.percentage ?? 0);
        setAmountCents(data.amount_cents ?? 0);
        setStartDate(formatDateForInput(data.start_date));
        setEndDate(formatDateForInput(data.end_date));
        setIsActive(data.is_active);
        setScopeType(data.scope_type);
        setCategorySlugs(data.category_slugs ?? []);
        setCustomGroupName(data.custom_group_name ?? "");
        setProductIds(data.product_ids ?? []);
      }
    });
  }, [promotionId]);

  const handleCategoryToggle = (slug: string) => {
    setCategorySlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError("Name is required");
      return;
    }
    if (scopeType === "categories" && categorySlugs.length === 0) {
      setError("Select at least one category when using Specific categories");
      return;
    }
    if (scopeType === "custom_group" && productIds.length === 0) {
      setError("Select at least one product when using Custom product group");
      return;
    }

    setSaving(true);
    const payload: PromotionCreatePayload = {
      name: name.trim(),
      code: code.trim() || undefined,
      type,
      percentage: type === "percentage_discount" ? percentage : undefined,
      amount_cents: type === "fixed_amount" ? amountCents : undefined,
      start_date: startDate,
      end_date: endDate,
      is_active: isActive,
      scope_type: scopeType,
      category_slugs: scopeType === "categories" ? categorySlugs : undefined,
      custom_group_name: scopeType === "custom_group" ? customGroupName.trim() || undefined : undefined,
      product_ids: productIds.length > 0 ? productIds : undefined,
    };

    if (isEdit && promotionId) {
      const { status, data, errorBody } = await updatePromotion(promotionId, payload);
      setSaving(false);
      if (status >= 200 && status < 300 && data) {
        onSave();
      } else {
        setError(errorBody?.detail ?? "Failed to update promotion");
      }
    } else {
      const { status, data, errorBody } = await createPromotion(payload);
      setSaving(false);
      if ((status === 200 || status === 201) && data) {
        onSave();
      } else {
        setError(errorBody?.detail ?? "Failed to create promotion");
      }
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-gray-500">Loading promotion…</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Promotion Details</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Summer Sale 2026"
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Coupon Code (optional)</label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. SUMMER20"
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm uppercase"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PromotionType)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                {PROMO_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            {type === "percentage_discount" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Percentage (%)</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={percentage}
                  onChange={(e) => setPercentage(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
              </div>
            )}
            {type === "fixed_amount" && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Amount (cents)</label>
                <input
                  type="number"
                  min={0}
                  value={amountCents}
                  onChange={(e) => setAmountCents(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                />
                <span className="text-xs text-gray-500 ml-1">{formatCents(amountCents)}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Applicability</label>
            <div className="space-y-3">
              {SCOPE_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="scope"
                    checked={scopeType === opt.value}
                    onChange={() => setScopeType(opt.value)}
                    className="mt-1"
                  />
                  <span className="text-sm">{opt.label}</span>
                </label>
              ))}

              {scopeType === "categories" && (
                <div className="ml-6 mt-2">
                  <p className="text-xs text-gray-500 mb-2">Hold Ctrl/Cmd to select multiple categories.</p>
                  <div className="flex flex-wrap gap-2">
                    {STOREFRONT_CATEGORIES.map((c) => (
                      <label key={c.slug} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={categorySlugs.includes(c.slug)}
                          onChange={() => handleCategoryToggle(c.slug)}
                          className="rounded"
                        />
                        <span className="text-sm">{c.name}</span>
                      </label>
                    ))}
                  </div>
                  <div className="mt-3">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Specific Products (Optional)
                    </label>
                    <p className="text-xs text-gray-500 mb-2">
                      Select specific products to apply this promotion to. Leave all unchecked to apply to all
                      products within the selected categories.
                    </p>
                    <ProductSelector
                      selectedIds={productIds}
                      onChange={setProductIds}
                      showCategoryFilter={true}
                    />
                  </div>
                </div>
              )}

              {scopeType === "custom_group" && (
                <div className="ml-6 mt-2 space-y-2">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Group name</label>
                    <input
                      type="text"
                      value={customGroupName}
                      onChange={(e) => setCustomGroupName(e.target.value)}
                      placeholder="e.g. Summer Sale Picks"
                      className="w-full max-w-md border border-gray-300 rounded-md px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Products</label>
                    <p className="text-xs text-gray-500 mb-2">
                      Select products to include in this custom group. All selected products will receive the
                      same discount.
                    </p>
                    <ProductSelector
                      selectedIds={productIds}
                      onChange={setProductIds}
                      showCategoryFilter={true}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="rounded"
              />
              <span className="text-sm font-medium">Active</span>
            </label>
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
