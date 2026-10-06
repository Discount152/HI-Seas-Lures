"use client";

import { useCallback, useMemo, useState } from "react";
import { RefreshCw, ExternalLink, Percent, BarChart3, Pencil, Trash2, Plus, Info } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import BoKpiMini from "@/bo/components/BoKpiMini";
import { Card, CardDescription, CardHeader, CardTitle } from "@/bo/ui/Card";
import { Button } from "@/bo/ui/Button";
import StatusPill from "@/bo/ui/StatusPill";
import { TBody, THead, TD, TR } from "@/bo/ui/Table";
import { PromotionDetailsForm } from "@/bo/components/PromotionDetailsForm";
import {
  listPromotions,
  deletePromotion,
  type Promotion,
} from "@/bo/lib/promotions";
import { getDiscountsSummary, type DiscountsSummaryResponse } from "@/bo/lib/metrics";
import { storefrontBaseUrl } from "@/bo/lib/urls";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { polyline } from "@/bo/lib/chart-utils";
import { useBoFetch } from "@/bo/lib/useBoFetch";
import { cn } from "@/bo/lib/cn";

type Tab = "promotions" | "analytics";

const RANGE_OPTIONS = [
  { key: "7d", label: "7d" },
  { key: "14d", label: "14d" },
  { key: "30d", label: "30d" },
  { key: "90d", label: "90d" },
] as const;

function rangeLabel(key: string): string {
  return RANGE_OPTIONS.find((o) => o.key === key)?.label ?? key;
}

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
  const promotionCount = promotionsData?.count ?? promotions.length;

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
    const height = 190;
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
    <div>
      <PageHeader
        title="Discounts"
        subtitle="Manage promotions and view discount analytics"
        right={
          <>
            <a href={storefrontBaseUrl()} target="_blank" rel="noopener noreferrer">
              <Button variant="ghost" size="sm">
                <ExternalLink strokeWidth={1.9} />
                View storefront
              </Button>
            </a>
            {tab === "analytics" && (
              <Button variant="primary" size="sm" onClick={refetch}>
                <RefreshCw strokeWidth={2} />
                Refresh
              </Button>
            )}
          </>
        }
      />

      <nav className="subnav">
        <button
          type="button"
          className={cn(tab === "promotions" && "on")}
          onClick={() => setTab("promotions")}
        >
          <Percent strokeWidth={1.9} />
          Promotions
        </button>
        <button
          type="button"
          className={cn(tab === "analytics" && "on")}
          onClick={() => setTab("analytics")}
        >
          <BarChart3 strokeWidth={1.9} />
          Analytics
        </button>
      </nav>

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

          <div className="table-card">
            <div className="table-head">
              <div className="t">
                Promotions <span>({promotionCount})</span>
              </div>
              <Button variant="primary" size="sm" onClick={() => setEditingId(null)}>
                <Plus strokeWidth={2.1} />
                New promotion
              </Button>
            </div>
            {promotions.length === 0 ? (
              <div style={{ padding: "48px 16px", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
                No promotions yet. Create your first one!
              </div>
            ) : (
              <div className="table-scroll">
                <table className="data">
                  <THead>
                    <tr>
                      <th>Name</th>
                      <th style={{ width: 150 }}>Type</th>
                      <th style={{ width: 90 }}>Value</th>
                      <th style={{ width: 180 }}>Dates</th>
                      <th>Scope</th>
                      <th style={{ width: 80 }}>Active</th>
                      <th className="r" style={{ width: 90 }}>
                        Actions
                      </th>
                    </tr>
                  </THead>
                  <TBody>
                    {promotions.map((p) => (
                      <TR key={p.id}>
                        <TD className="cell-strong">{p.name}</TD>
                        <TD subtle>{p.type.replace(/_/g, " ")}</TD>
                        <TD numeric>{valueLabel(p)}</TD>
                        <TD subtle>
                          {formatDate(p.start_date)} – {formatDate(p.end_date)}
                        </TD>
                        <TD subtle>{scopeLabel(p)}</TD>
                        <TD>
                          <StatusPill tone={p.is_active ? "success" : "neutral"}>
                            {p.is_active ? "Yes" : "No"}
                          </StatusPill>
                        </TD>
                        <TD align="right">
                          <span className="rowicon-btn">
                            <button
                              type="button"
                              className="iconlink"
                              title="Edit"
                              onClick={() => setEditingId(p.id)}
                            >
                              <Pencil strokeWidth={1.9} />
                            </button>
                            <button
                              type="button"
                              className="iconlink danger"
                              title="Delete"
                              onClick={() => handleDelete(p.id)}
                            >
                              <Trash2 strokeWidth={1.9} />
                            </button>
                          </span>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {tab === "analytics" && (
        <>
          {!error && (
            <div className="head-actions" style={{ justifyContent: "flex-end", marginBottom: 16 }}>
              <div className="seg" role="group" aria-label="Date range">
                {RANGE_OPTIONS.map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    className={range === o.key ? "on" : undefined}
                    onClick={() => setRange(o.key)}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {hasNoData && (
            <Card>
              <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
                No discount data yet. Data will appear once you have paid orders with discounts in the selected
                period.
              </div>
            </Card>
          )}

          {summary && !hasNoData && (
            <div className="kpi-strip" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
              <BoKpiMini label="Discounted orders" value={summary.kpis.discounted_orders_count} />
              <BoKpiMini label="Total discount" value={formatCents(summary.kpis.total_discount_cents)} />
              <BoKpiMini label="Avg discount / order" value={formatCents(summary.kpis.avg_discount_per_discounted_cents)} />
              <BoKpiMini label="Discounted revenue" value={formatCents(summary.kpis.discounted_revenue_cents)} />
              <BoKpiMini label="AOV — discounted" value={formatCents(summary.kpis.aov_discounted_cents)} />
              <BoKpiMini label="AOV — non-discounted" value={formatCents(summary.kpis.aov_non_discounted_cents)} />
            </div>
          )}

          {summary && !hasNoData && chartData && (
            <div className="grid">
              <Card className="col-6">
                <CardHeader>
                  <div>
                    <CardTitle>Discount amount over time</CardTitle>
                    <CardDescription>Daily · {rangeLabel(range)}</CardDescription>
                  </div>
                </CardHeader>
                <svg
                  viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                  preserveAspectRatio="none"
                  style={{ width: "100%", height: 190 }}
                >
                  <g stroke="#eef1f4" strokeWidth="1">
                    <line x1="0" y1="45" x2={chartData.width} y2="45" />
                    <line x1="0" y1="95" x2={chartData.width} y2="95" />
                    <line x1="0" y1="145" x2={chartData.width} y2="145" />
                  </g>
                  <polyline
                    points={chartData.discountLine}
                    fill="none"
                    stroke="var(--primary)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Card>
              <Card className="col-6">
                <CardHeader>
                  <div>
                    <CardTitle>Discounted orders share</CardTitle>
                    <CardDescription>Daily · {rangeLabel(range)}</CardDescription>
                  </div>
                </CardHeader>
                <svg
                  viewBox={`0 0 ${chartData.width} ${chartData.height}`}
                  preserveAspectRatio="none"
                  style={{ width: "100%", height: 190 }}
                >
                  <g stroke="#eef1f4" strokeWidth="1">
                    <line x1="0" y1="45" x2={chartData.width} y2="45" />
                    <line x1="0" y1="95" x2={chartData.width} y2="95" />
                    <line x1="0" y1="145" x2={chartData.width} y2="145" />
                  </g>
                  <polyline
                    points={chartData.shareLine}
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Card>
            </div>
          )}

          {isLoading && (
            <Card>
              <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>
                Loading discount analytics…
              </div>
            </Card>
          )}

          {error && (
            <Card>
              <div
                style={{
                  padding: "32px 0",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 12,
                }}
              >
                <span style={{ color: "var(--muted)", fontSize: 13 }}>
                  No discount analytics available. This may be because there&apos;s no data yet or the server
                  couldn&apos;t be reached.
                </span>
                <Button variant="secondary" size="sm" onClick={refetch}>
                  <RefreshCw />
                  Try again
                </Button>
              </div>
            </Card>
          )}
        </>
      )}

      <div className="footnote">
        <Info strokeWidth={1.9} />
        Discounts uses in-page tabs (Promotions / Analytics) — no reload
      </div>
    </div>
  );
}
