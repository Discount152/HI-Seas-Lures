"use client";



import { useCallback, useEffect, useState } from "react";

import { Download, RefreshCw, Info } from "lucide-react";

import PageHeader from "@/bo/components/PageHeader";

import { Card, CardHeader, CardTitle, CardDescription } from "@/bo/ui/Card";

import { Button } from "@/bo/ui/Button";

import { cn } from "@/bo/lib/cn";

import { getOrdersSummary, getCustomersSummary, getFinanceSummary, getAnalyticsFeed } from "@/bo/lib/metrics";

import { useCurrency } from "@/bo/contexts/CurrencyContext";



const RANGE_OPTIONS = [

  { key: "7d", label: "7d" },

  { key: "14d", label: "14d" },

  { key: "30d", label: "30d" },

  { key: "90d", label: "90d" },

] as const;



/** Phase 6: Analytics & Reports — filtered views on existing aggregates. */

export default function AnalyticsPage() {

  const { formatCents } = useCurrency();

  const [range, setRange] = useState("30d");

  const [ordersSummary, setOrdersSummary] = useState<Awaited<ReturnType<typeof getOrdersSummary>>["data"]>(null);

  const [customersSummary, setCustomersSummary] = useState<Awaited<ReturnType<typeof getCustomersSummary>>["data"]>(null);

  const [financeSummary, setFinanceSummary] = useState<Awaited<ReturnType<typeof getFinanceSummary>>["data"]>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState(false);



  const fetchAll = useCallback(async () => {

    const to = new Date();

    const from = new Date();

    if (range === "7d") from.setDate(from.getDate() - 7);

    else if (range === "14d") from.setDate(from.getDate() - 14);

    else if (range === "90d") from.setDate(from.getDate() - 90);

    else from.setDate(from.getDate() - 30);

    const date_from = from.toISOString().split("T")[0];

    const date_to = to.toISOString().split("T")[0];

    setIsLoading(true);

    setError(false);

    const [ordersRes, customersRes, financeRes] = await Promise.all([

      getOrdersSummary({ range, compare: false, status: "paid" }),

      getCustomersSummary({ date_from, date_to }),

      getFinanceSummary({ range }),

    ]);

    if (ordersRes.status === 200) setOrdersSummary(ordersRes.data);

    else setError(true);

    if (customersRes.status === 200) setCustomersSummary(customersRes.data);

    if (financeRes.status === 200) setFinanceSummary(financeRes.data);

    setIsLoading(false);

  }, [range]);



  useEffect(() => {

    queueMicrotask(() => fetchAll());

  }, [fetchAll]);



  const rangeLabel =

    range === "7d"

      ? "Last 7 days"

      : range === "14d"

        ? "Last 14 days"

        : range === "90d"

          ? "Last 90 days"

          : "Last 30 days";



  return (

    <div>

      <PageHeader

        title="Analytics"

        subtitle="Combined view of orders, customers, and revenue · export when needed"

        right={

          <>

            <div className="seg" role="group" aria-label="Date range">

              {RANGE_OPTIONS.map((o) => (

                <button

                  key={o.key}

                  type="button"

                  className={cn(range === o.key && "on")}

                  onClick={() => setRange(o.key)}

                >

                  {o.label}

                </button>

              ))}

            </div>

            <Button variant="primary" size="sm" onClick={fetchAll}>

              <RefreshCw /> Refresh

            </Button>

          </>

        }

      />



      {isLoading && (

        <Card>

          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>

            Loading analytics…

          </div>

        </Card>

      )}



      {error && !ordersSummary && !isLoading && (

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

            <p className="msg-err">Failed to load analytics</p>

            <Button variant="ghost" size="sm" onClick={fetchAll}>

              <RefreshCw /> Retry

            </Button>

          </div>

        </Card>

      )}



      {!isLoading && (ordersSummary || customersSummary || financeSummary) && (

        <>

          <div className="grid" style={{ marginBottom: 16 }}>

            <Card className="col-4" style={{ gridColumn: "span 4" }}>

              <CardHeader>

                <div>

                  <CardTitle>Orders</CardTitle>

                  <CardDescription>{rangeLabel}</CardDescription>

                </div>

              </CardHeader>

              {ordersSummary?.kpis ? (

                <>

                  <div className="drow">

                    <span className="k">Net sales</span>

                    <span className="v">{formatCents(ordersSummary.kpis.net_merch_sales_cents)}</span>

                  </div>

                  <div className="drow">

                    <span className="k">Orders paid</span>

                    <span className="v">{ordersSummary.kpis.orders_paid}</span>

                  </div>

                  <div className="drow">

                    <span className="k">AOV</span>

                    <span className="v">{formatCents(ordersSummary.kpis.aov_cents)}</span>

                  </div>

                </>

              ) : (

                <p style={{ fontSize: 13, color: "var(--muted-2)" }}>—</p>

              )}

            </Card>



            <Card className="col-4" style={{ gridColumn: "span 4" }}>

              <CardHeader>

                <div>

                  <CardTitle>Customers</CardTitle>

                  <CardDescription>{rangeLabel}</CardDescription>

                </div>

              </CardHeader>

              {customersSummary?.kpis ? (

                <>

                  <div className="drow">

                    <span className="k">Unique</span>

                    <span className="v">{customersSummary.kpis.unique_customers}</span>

                  </div>

                  <div className="drow">

                    <span className="k">New / Returning</span>

                    <span className="v">

                      {customersSummary.kpis.new_customers} / {customersSummary.kpis.returning_customers}

                    </span>

                  </div>

                  <div className="drow">

                    <span className="k">Avg. lifetime value</span>

                    <span className="v">

                      {customersSummary.kpis.avg_lifetime_spend_cents != null

                        ? formatCents(customersSummary.kpis.avg_lifetime_spend_cents)

                        : "—"}

                    </span>

                  </div>

                </>

              ) : (

                <p style={{ fontSize: 13, color: "var(--muted-2)" }}>—</p>

              )}

            </Card>



            <Card className="col-4" style={{ gridColumn: "span 4" }}>

              <CardHeader>

                <div>

                  <CardTitle>Finance</CardTitle>

                  <CardDescription>{rangeLabel}</CardDescription>

                </div>

              </CardHeader>

              {financeSummary?.kpis ? (

                <>

                  <div className="drow">

                    <span className="k">Revenue</span>

                    <span className="v">{formatCents(financeSummary.kpis.revenue_cents)}</span>

                  </div>

                  <div className="drow">

                    <span className="k">Gross profit</span>

                    <span className="v">{formatCents(financeSummary.kpis.gross_profit_cents)}</span>

                  </div>

                  <div className="drow">

                    <span className="k">Orders</span>

                    <span className="v">{financeSummary.kpis.orders_count}</span>

                  </div>

                </>

              ) : (

                <p style={{ fontSize: 13, color: "var(--muted-2)" }}>—</p>

              )}

            </Card>

          </div>



          <Card>

            <CardHeader>

              <div>

                <CardTitle>Data feed &amp; reports</CardTitle>

                <CardDescription>Export combined analytics for BI tools</CardDescription>

              </div>

            </CardHeader>

            <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6, marginBottom: 14 }}>

              Export combined analytics as JSON for BI tools or custom reports, using the date range above.

            </p>

            <Button

              variant="ghost"

              size="sm"

              onClick={async () => {

                const to = new Date();

                const from = new Date();

                if (range === "7d") from.setDate(from.getDate() - 7);

                else if (range === "14d") from.setDate(from.getDate() - 14);

                else if (range === "90d") from.setDate(from.getDate() - 90);

                else from.setDate(from.getDate() - 30);

                const date_from = from.toISOString().split("T")[0];

                const date_to = to.toISOString().split("T")[0];

                const { status, data } = await getAnalyticsFeed({ date_from, date_to });

                if (status === 200 && data && !("error" in data)) {

                  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });

                  const a = document.createElement("a");

                  a.href = URL.createObjectURL(blob);

                  a.download = `analytics-feed-${date_from}-${date_to}.json`;

                  a.click();

                  URL.revokeObjectURL(a.href);

                }

              }}

            >

              <Download /> Export JSON

            </Button>

            <p style={{ fontSize: 12, color: "var(--muted-2)", marginTop: 12 }}>

              Custom reports (sales by product, cohort analysis) — coming soon. Use the dashboard and Orders / Finance

              pages for now.

            </p>

          </Card>



          <div className="footnote">

            <Info strokeWidth={1.9} />

            Analytics is a combined read-only view across Orders, Customers, and Finance

          </div>

        </>

      )}

    </div>

  );

}

