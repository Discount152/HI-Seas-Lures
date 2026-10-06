"use client";

import { useCallback, useMemo, useState } from "react";
import { RefreshCw, ExternalLink, Percent, BarChart3, Pencil, Trash2 } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { PromotionDetailsForm } from "@/components/bo/PromotionDetailsForm";
import {
  listPromotions,
  deletePromotion,
  type Promotion,
} from "@/lib/promotions";
import { getDiscountsSummary, type DiscountsSummaryResponse } from "@/lib/metrics";
import { storefrontBaseUrl } from "@/lib/urls";
import { useCurrency } from "@/contexts/CurrencyContext";
import { polyline } from "@/lib/chart-utils";
import { useBoFetch } from "@/lib/useBoFetch";
import { cn } from "@/lib/cn";

type Tab = "promotions" | "analytics";

function formatDate(d: string): string {
  if (!d) return "—";
  const [y, m, day] = d.split("-");
  return `${m}/${day}/${y}`;
}

function scopeLabel(p: Promotion): string {
  if (p.scope_type === "all") return "All categories";
  if (p.scope_type === "categories") return p.category_slugs?.join(", ") || "Categories";
  if (p.scope_type === "custom_group") return p.custom_group_name || "Custom group";
  return p.scope_type;
}

function valueLabel(p: Promotion): string {
  if (p.type === "percentage_discount") return `${p.percentage}%`;
  if (p.type === "fixed_amount") return `€${(p.amount_cents / 100).toFixed(2)}`;
  if (p.type === "free_shipping") return "Free shipping";
  return "—";
}

export default function DiscountsPage() {
  const { formatCents } = useCurrency();
  const [tab, setTab] = useState<Tab>("promotions");
  const [editingId, setEditingId] = useState<number | null>(null);
  const [range, setRange] = useState("30d");

  const promotionsFetcher = useCallback(() => listPromotions(), []);
  const { data: promotionsData, refetch: refetchPromotions } = useBoFetch<{ results: Promotion[]; count: number }>({
    fetcher: promotionsFetcher,
  });
  const promotions = promotionsData?.results ?? [];

  const analyticsFetcher = useCallback(
    () => getDiscountsSummary({ range }),
    [range]
  );
  const { data: summary, isLoading, error, refetch } = useBoFetch<DiscountsSummaryResponse>({
    fetcher: analyticsFetcher,
    enabled: tab === "analytics",
  });

  const hasNoData = summary && summary.kpis.discounted_orders_count === 0 && summary.kpis.total_discount_cents === 0;

  const chartData = useMemo(() => {
    if (!summary?.series_daily) return null;
    const width = 640;
    const height = 200;
    const pad = 12;
    const discount = summary.series_daily.map((d) => d.discount_cents);
    const share = summary.series_daily.map((d) => d.discounted_share);
    return {
      width,
      height,
      pad,
      discountLine: polyline(discount, width, height, pad),
      shareLine: polyline(share, width, height, pad),
    };
  }, [summary]);

  const handleDelete = async (id: number) => {
    if (!confirm("Delete this promotion?")) return;
    const { status } = await deletePromotion(id);
    if (status === 204) refetchPromotions();
    if (editingId === id) setEditingId(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Discounts"
        subtitle="Manage promotions and view discount analytics"
        right={
          <div className="flex items-center gap-2">
            <a
              href={storefrontBaseUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <ExternalLink className="h-4 w-4" />
              View storefront
            </a>
            {tab === "analytics" && (
              <Button variant="secondary" size="sm" onClick={refetch}>
                <RefreshCw className="h-4 w-4 mr-1" />
                Refresh
              </Button>
            )}
          </div>
        }
      />

      <div className="flex gap-1 border-b border-gray-200">
        <button
          type="button"
          onClick={() => setTab("promotions")}
          className={cn(
            "px-4 py-2 text-sm font-medium rounded-t-lg -mb-px flex items-center gap-2",
            tab === "promotions"
              ? "bg-white border border-b-0 border-gray-200 text-gray-900"
              : "text-gray-600 hover:text-gray-900"
          )}
        >
          <Percent className="h-4 w-4" />
          Promotions
        </button>
        <button
          type="button"
          onClick={() => setTab("analytics")}
          className={cn(
            "px-4 py-2 text-sm font-medium rounded-t-lg -mb-px flex items-center gap-2",
            tab === "analytics"
              ? "bg-white border border-b-0 border-gray-200 text-gray-900"
              : "text-gray-600 hover:text-gray-900"
          )}
        >
          <BarChart3 className="h-4 w-4" />
          Analytics
        </button>
      </div>

      {tab === "promotions" && (
        <>
          <PromotionDetailsForm
            promotionId={editingId}
            onSave={() => {
              refetchPromotions();
              setEditingId(null);
            }}
            onCancel={() => setEditingId(null)}
          />

          <Card>
            <CardHeader>
              <CardTitle>Promotions</CardTitle>
            </CardHeader>
            <CardContent>
              {promotions.length === 0 ? (
                <div className="py-12 text-center text-gray-600">
                  No promotions yet. Create your first one!
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 pr-4 font-medium text-gray-700">Name</th>
                        <th className="text-left py-2 pr-4 font-medium text-gray-700">Type</th>
                        <th className="text-left py-2 pr-4 font-medium text-gray-700">Value</th>
                        <th className="text-left py-2 pr-4 font-medium text-gray-700">Dates</th>
                        <th className="text-left py-2 pr-4 font-medium text-gray-700">Scope</th>
                        <th className="text-left py-2 pr-4 font-medium text-gray-700">Active</th>
                        <th className="text-right py-2 font-medium text-gray-700">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {promotions.map((p) => (
                        <tr key={p.id} className="border-b border-gray-100 hover:bg-gray-50">
                          <td className="py-2 pr-4 font-medium">{p.name}</td>
                          <td className="py-2 pr-4 text-gray-600">{p.type.replace(/_/g, " ")}</td>
                          <td className="py-2 pr-4">{valueLabel(p)}</td>
                          <td className="py-2 pr-4 text-gray-600">
                            {formatDate(p.start_date)} – {formatDate(p.end_date)}
                          </td>
                          <td className="py-2 pr-4 text-gray-600">{scopeLabel(p)}</td>
                          <td className="py-2 pr-4">{p.is_active ? "Yes" : "No"}</td>
                          <td className="py-2 text-right">
                            <button
                              type="button"
                              onClick={() => setEditingId(p.id)}
                              className="text-indigo-600 hover:text-indigo-800 p-1"
                              title="Edit"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(p.id)}
                              className="text-red-600 hover:text-red-800 p-1 ml-1"
                              title="Delete"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {tab === "analytics" && (
        <>
          {hasNoData && (
            <Card>
              <CardContent className="py-12">
                <div className="text-center text-gray-600">
                  No discount data yet. Data will appear once you have paid orders with discounts in the selected
                  period.
                </div>
              </CardContent>
            </Card>
          )}

          {summary && !hasNoData && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Discounted Orders</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{summary.kpis.discounted_orders_count}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Total Discount Amount</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.total_discount_cents)}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Avg Discount/Order</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {formatCents(summary.kpis.avg_discount_per_discounted_cents)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Discounted Revenue</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {formatCents(summary.kpis.discounted_revenue_cents)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">AOV Discounted</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {formatCents(summary.kpis.aov_discounted_cents)}
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">AOV Non-Discounted</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-gray-900">
                    {formatCents(summary.kpis.aov_non_discounted_cents)}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {summary && !hasNoData && chartData && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>Discount Amount Over Time</CardTitle>
                    <select
                      value={range}
                      onChange={(e) => setRange(e.target.value)}
                      className="text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                    >
                      <option value="7d">7 days</option>
                      <option value="14d">14 days</option>
                      <option value="30d">30 days</option>
                      <option value="90d">90 days</option>
                    </select>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center">
                    <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[200px]">
                      <line
                        x1={chartData.pad}
                        y1={chartData.height - chartData.pad}
                        x2={chartData.width - chartData.pad}
                        y2={chartData.height - chartData.pad}
                        stroke="rgb(229 231 235)"
                        strokeWidth="1"
                      />
                      <polyline
                        points={chartData.discountLine}
                        fill="none"
                        stroke="rgb(var(--accent))"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Discounted Orders Share</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64 flex items-center justify-center">
                    <svg viewBox={`0 0 ${chartData.width} ${chartData.height}`} className="w-full h-[200px]">
                      <line
                        x1={chartData.pad}
                        y1={chartData.height - chartData.pad}
                        x2={chartData.width - chartData.pad}
                        y2={chartData.height - chartData.pad}
                        stroke="rgb(229 231 235)"
                        strokeWidth="1"
                      />
                      <polyline
                        points={chartData.shareLine}
                        fill="none"
                        stroke="rgb(var(--accent2))"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {isLoading && (
            <Card>
              <CardContent className="py-12">
                <div className="text-center text-gray-500">Loading discount analytics…</div>
              </CardContent>
            </Card>
          )}

          {error && (
            <Card>
              <CardContent className="py-12">
                <div className="flex flex-col items-center gap-3 text-center">
                  <span className="text-gray-600">
                    No discount analytics available. This may be because there&apos;s no data yet or the server
                    couldn&apos;t be reached.
                  </span>
                  <Button variant="secondary" size="sm" onClick={refetch}>
                    <RefreshCw className="h-4 w-4 mr-1" />
                    Try again
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
