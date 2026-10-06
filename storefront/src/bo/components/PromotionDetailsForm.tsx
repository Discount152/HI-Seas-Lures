"use client";

import { useEffect, useState } from "react";
import { Button } from "@/bo/ui/Button";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { ProductSelector } from "./ProductSelector";
import {
  createPromotion,
  updatePromotion,
  getPromotion,
  type PromotionCreatePayload,
  type PromotionScopeType,
  type PromotionType,
} from "@/bo/lib/promotions";
import { STOREFRONT_CATEGORIES } from "@/bo/lib/storefront-categories";
import { useCurrency } from "@/bo/contexts/CurrencyContext";

type PromotionDetailsFormProps = {
  promotionId: number | null;
  onSave: () => void;
  onCancel: () => void;
};

const PROMO_TYPES: { value: PromotionType; label: string }[] = [
  { value: "percentage_discount", label: "Percentage discount" },
  { value: "fixed_amount", label: "Fixed amount" },
  { value: "free_shipping", label: "Free shipping" },
];

const SCOPE_OPTIONS: { value: PromotionScopeType; label: string }[] = [
  { value: "all", label: "All categories" },
  { value: "categories", label: "Selected categories" },
  { value: "custom_group", label: "Custom group" },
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
      <Card style={{ marginBottom: 16 }}>
        <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
          Loading promotion…
        </div>
      </Card>
    );
  }

  return (
    <Card style={{ marginBottom: 16 }}>
      <CardHeader>
        <CardTitle>{isEdit ? "Edit promotion" : "New promotion"}</CardTitle>
      </CardHeader>
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          {error && <p className="msg-err">{error}</p>}

          <div className="dfield">
            <label>Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Summer Kickoff"
              required
            />
          </div>

          <div className="dfield">
            <label>
              Coupon code <span style={{ fontWeight: 400, color: "var(--muted-2)" }}>(optional)</span>
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. SUMMER20"
              style={{ textTransform: "uppercase" }}
            />
          </div>

          <div className="fg2">
            <div className="dfield">
              <label>Type</label>
              <select value={type} onChange={(e) => setType(e.target.value as PromotionType)}>
                {PROMO_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            {type === "percentage_discount" && (
              <div className="dfield">
                <label>Value</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={percentage}
                  onChange={(e) => setPercentage(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                  placeholder="e.g. 15"
                />
              </div>
            )}
            {type === "fixed_amount" && (
              <div className="dfield">
                <label>Value (cents)</label>
                <input
                  type="number"
                  min={0}
                  value={amountCents}
                  onChange={(e) => setAmountCents(Math.max(0, Math.floor(Number(e.target.value) || 0)))}
                />
                <span className="sec-note">{formatCents(amountCents)}</span>
              </div>
            )}
            {type === "free_shipping" && (
              <div className="dfield">
                <label>Value</label>
                <input type="text" value="Free shipping" disabled />
              </div>
            )}
          </div>

          <div className="fg2">
            <div className="dfield">
              <label>Start date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
              />
            </div>
            <div className="dfield">
              <label>End date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="dfield">
            <label>Scope</label>
            <select
              value={scopeType}
              onChange={(e) => setScopeType(e.target.value as PromotionScopeType)}
            >
              {SCOPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {scopeType === "categories" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <p className="sec-note">Hold Ctrl/Cmd to select multiple categories.</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
                {STOREFRONT_CATEGORIES.map((c) => (
                  <label key={c.slug} className="check">
                    <input
                      type="checkbox"
                      checked={categorySlugs.includes(c.slug)}
                      onChange={() => handleCategoryToggle(c.slug)}
                    />
                    {c.name}
                  </label>
                ))}
              </div>
              <div className="dfield">
                <label>Specific products (optional)</label>
                <p className="sec-note">
                  Select specific products to apply this promotion to. Leave all unchecked to apply to all products
                  within the selected categories.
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
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div className="dfield">
                <label>Group name</label>
                <input
                  type="text"
                  value={customGroupName}
                  onChange={(e) => setCustomGroupName(e.target.value)}
                  placeholder="e.g. Summer Sale Picks"
                />
              </div>
              <div className="dfield">
                <label>Products</label>
                <p className="sec-note">
                  Select products to include in this custom group. All selected products will receive the same
                  discount.
                </p>
                <ProductSelector
                  selectedIds={productIds}
                  onChange={setProductIds}
                  showCategoryFilter={true}
                />
              </div>
            </div>
          )}

          <label className="check">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Active
          </label>
        </div>

        <div className="modal-foot">
          <Button type="button" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
