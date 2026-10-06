"use client";



import { useCallback, useEffect, useMemo, useState } from "react";

import { Download, RefreshCw } from "lucide-react";

import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";

import { Button } from "@/bo/ui/Button";

import Link from "next/link";

import {

  getFinanceSummary,

  getFinanceVatSummary,

  getFinanceVatExportUrl,

  getFinanceLedgerSummary,

  getOrdersReceivables,

  type FinanceSummaryResponse,

  type FinanceVatSummaryResponse,

  type FinanceLedgerSummaryResponse,

} from "@/bo/lib/metrics";

import { apiBaseUrl } from "@/bo/lib/api";

import { polyline } from "@/bo/lib/chart-utils";

import { useCurrency } from "@/bo/contexts/CurrencyContext";

import { useFinanceHeaderActions } from "@/bo/finance-header-actions";



const RANGE_OPTIONS = [

  { value: "7d", label: "7d" },

  { value: "14d", label: "14d" },

  { value: "30d", label: "30d" },

  { value: "90d", label: "90d" },

] as const;



const RANGE_PERIOD_LABEL: Record<string, string> = {

  "7d": "Last 7 days",

  "14d": "Last 14 days",

  "30d": "Last 30 days",

  "90d": "Last 90 days",

};



/** Finance Overview — revenue, COGS, gross profit, VAT, ledger, receivables. */

export default function FinanceOverviewPage() {

  const { formatCents } = useCurrency();

  const [summary, setSummary] = useState<FinanceSummaryResponse | null>(null);

  const [vatSummary, setVatSummary] = useState<FinanceVatSummaryResponse | null>(null);

  const [ledgerSummary, setLedgerSummary] = useState<FinanceLedgerSummaryResponse | null>(null);

  const [receivables, setReceivables] = useState<{ total_due_cents: number; count: number } | null>(null);

  const [isLoading, setIsLoading] = useState(true);

  const [error, setError] = useState(false);

  const [range, setRange] = useState("30d");



  const fetchSummary = useCallback(async () => {

    setIsLoading(true);

    setError(false);

    const [summaryRes, vatRes, ledgerRes, recRes] = await Promise.all([

      getFinanceSummary({ range }),

      getFinanceVatSummary({ range }),

      getFinanceLedgerSummary({ range }),

      getOrdersReceivables(),

    ]);

    if (summaryRes.status === 200 && summaryRes.data) setSummary(summaryRes.data);

    else setError(true);

    if (vatRes.status === 200 && vatRes.data) setVatSummary(vatRes.data);

    if (ledgerRes.status === 200 && ledgerRes.data) setLedgerSummary(ledgerRes.data);

    if (recRes.status === 200 && recRes.data) setReceivables({ total_due_cents: recRes.data.total_due_cents, count: recRes.data.count });

    else setReceivables(null);

    setIsLoading(false);

  }, [range]);



  useEffect(() => {

    queueMicrotask(() => fetchSummary());

  }, [fetchSummary]);



  const headerActions = useMemo(

    () => (

      <>

        <div className="seg" role="group" aria-label="Date range">

          {RANGE_OPTIONS.map((opt) => (

            <button

              key={opt.value}

              type="button"

              className={range === opt.value ? "on" : undefined}

              onClick={() => setRange(opt.value)}

            >

              {opt.label}

            </button>

          ))}

        </div>

        <Button variant="ghost" size="sm" onClick={fetchSummary}>

          <RefreshCw strokeWidth={1.9} />

          Refresh

        </Button>

      </>

    ),

    [range, fetchSummary]

  );



  useFinanceHeaderActions(headerActions);



  const chartData = useMemo(() => {

    if (!summary?.series_daily?.length) return null;

    const width = 960;

    const height = 220;

    const pad = 12;

    const values = summary.series_daily.map((d) => d.revenue_cents);

    return {

      width,

      height,

      pad,

      line: polyline(values, width, height, pad),

      dates: summary.series_daily.map((d) => d.date),

    };

  }, [summary]);



  const chartDateLabels = useMemo(() => {

    if (!chartData?.dates.length) return [];

    const dates = chartData.dates;

    if (dates.length <= 5) return dates;

    const step = Math.floor((dates.length - 1) / 4);

    return [0, step, step * 2, step * 3, dates.length - 1].map((i) => dates[i]);

  }, [chartData]);



  const periodLabel = RANGE_PERIOD_LABEL[range] ?? `Last ${range}`;



  return (

    <div>

      {summary && (

        <>

          <div className="kpi-5">

            <section className="card">

              <div className="card-head">

                <div>

                  <div className="card-title">Revenue</div>

                  <div className="card-sub">{periodLabel}</div>

                </div>

              </div>

              <div className="kpi-value">{formatCents(summary.kpis.revenue_cents)}</div>

            </section>

            <section className="card">

              <div className="card-head">

                <div>

                  <div className="card-title">COGS</div>

                  <div className="card-sub">{periodLabel}</div>

                </div>

              </div>

              <div className="kpi-value">{formatCents(summary.kpis.cogs_cents)}</div>

            </section>

            <section className="card">

              <div className="card-head">

                <div>

                  <div className="card-title">Gross profit</div>

                  <div className="card-sub">{periodLabel}</div>

                </div>

              </div>

              <div className="kpi-value">{formatCents(summary.kpis.gross_profit_cents)}</div>

            </section>

            <section className="card">

              <div className="card-head">

                <div>

                  <div className="card-title">Tax</div>

                  <div className="card-sub">{periodLabel}</div>

                </div>

              </div>

              <div className="kpi-value">{formatCents(summary.kpis.tax_cents)}</div>

            </section>

            <section className="card">

              <div className="card-head">

                <div>

                  <div className="card-title">Orders</div>

                  <div className="card-sub">{periodLabel}</div>

                </div>

              </div>

              <div className="kpi-value">{summary.kpis.orders_count.toLocaleString()}</div>

            </section>

          </div>



          {chartData && (

            <Card style={{ marginBottom: 16 }}>

              <CardHeader>

                <div>

                  <CardTitle>Revenue over time</CardTitle>

                  <div className="card-sub">Daily · {periodLabel.toLowerCase()}</div>

                </div>

                <div className="legend">

                  <span className="lg">

                    <span className="sw" style={{ background: "var(--primary)" }} />

                    Revenue

                  </span>

                </div>

              </CardHeader>

              <svg

                viewBox={`0 0 ${chartData.width} ${chartData.height}`}

                preserveAspectRatio="none"

                style={{ width: "100%", height: 220 }}

              >

                <g stroke="#eef1f4" strokeWidth="1">

                  <line x1="0" y1="45" x2={chartData.width} y2="45" />

                  <line x1="0" y1="95" x2={chartData.width} y2="95" />

                  <line x1="0" y1="145" x2={chartData.width} y2="145" />

                  <line x1="0" y1="195" x2={chartData.width} y2="195" />

                </g>

                <polyline

                  points={chartData.line}

                  fill="none"

                  stroke="var(--primary)"

                  strokeWidth="2.4"

                  strokeLinecap="round"

                  strokeLinejoin="round"

                />

              </svg>

              {chartDateLabels.length > 0 && (

                <div

                  style={{

                    display: "flex",

                    justifyContent: "space-between",

                    fontSize: 11,

                    color: "var(--muted-2)",

                    marginTop: 8,

                  }}

                >

                  {chartDateLabels.map((d) => (

                    <span key={d}>

                      {new Date(d).toLocaleDateString(undefined, { month: "short", day: "numeric" })}

                    </span>

                  ))}

                </div>

              )}

            </Card>

          )}



          {ledgerSummary && (

            <Card style={{ marginBottom: 16 }}>

              <CardHeader>

                <div>

                  <CardTitle>Ledger summary</CardTitle>

                  <div className="card-sub">

                    {ledgerSummary.period.start} – {ledgerSummary.period.end}

                  </div>

                </div>

              </CardHeader>

              <div className="mgrid">

                <div className="mcell">

                  <div className="ml">Income</div>

                  <div className="mv">{formatCents(ledgerSummary.income_cents)}</div>

                </div>

                <div className="mcell">

                  <div className="ml">Expenses</div>

                  <div className="mv">{formatCents(ledgerSummary.expenses_cents)}</div>

                </div>

                <div className="mcell">

                  <div className="ml">VAT collected</div>

                  <div className="mv">{formatCents(ledgerSummary.vat_collected_cents)}</div>

                </div>

                <div className="mcell">

                  <div className="ml">VAT deductible</div>

                  <div className="mv">{formatCents(ledgerSummary.vat_deductible_cents)}</div>

                </div>

                <div className="mcell">

                  <div className="ml">Net VAT</div>

                  <div className="mv">{formatCents(ledgerSummary.net_vat_cents)}</div>

                </div>

                <div className="mcell">

                  <div className="ml">Profit-relevant</div>

                  <div className="mv strong">{formatCents(ledgerSummary.profit_relevant_cents)}</div>

                </div>

              </div>

            </Card>

          )}



          {receivables && receivables.count > 0 && (

            <Card style={{ marginBottom: 16 }}>

              <CardHeader>

                <div>

                  <CardTitle>Receivables</CardTitle>

                  <div className="card-sub">Unpaid orders</div>

                </div>

              </CardHeader>

              <div className="receiv">

                <div>

                  <div className="amt">{formatCents(receivables.total_due_cents)}</div>

                  <div className="sub">

                    {receivables.count} unpaid order{receivables.count !== 1 ? "s" : ""}

                  </div>

                </div>

                <Link href="/bo/orders?status=pending" className="btn btn-ghost">

                  View receivables

                </Link>

              </div>

            </Card>

          )}



          {vatSummary && (

            <Card>

              <CardHeader>

                <div>

                  <CardTitle>VAT breakdown</CardTitle>

                  <div className="card-sub">

                    {vatSummary.period.start} – {vatSummary.period.end}

                  </div>

                </div>

                <div className="head-actions">

                  <a

                    href={`${apiBaseUrl()}/bo/api/orders/export.csv?range=${range}`}

                    download

                    target="_blank"

                    rel="noopener noreferrer"

                    className="btn btn-ghost btn-sm"

                  >

                    Export for reconciliation

                  </a>

                  <a

                    href={getFinanceVatExportUrl({ range })}

                    download

                    target="_blank"

                    rel="noopener noreferrer"

                    className="btn btn-ghost btn-sm"

                  >

                    <Download strokeWidth={1.9} />

                    Export VAT report

                  </a>

                </div>

              </CardHeader>

              <div className="vatgrid">

                {vatSummary.by_rate.map((r) => (

                  <div key={r.rate} className="vatcell">

                    <div className="r">VAT {r.rate}%</div>

                    <div className="t">{formatCents(r.turnover_cents)}</div>

                    <div className="x">{formatCents(r.vat_cents)} VAT</div>

                  </div>

                ))}

              </div>

              <div className="vat-summary">

                <div className="row">

                  <span className="k">VAT collected (sales)</span>

                  <span className="v">{formatCents(vatSummary.total_vat_cents)}</span>

                </div>

                {vatSummary.deductible_vat_cents != null && (

                  <div className="row">

                    <span className="k">VAT deductible (purchases)</span>

                    <span className="v">−{formatCents(vatSummary.deductible_vat_cents)}</span>

                  </div>

                )}

                {vatSummary.net_vat_cents != null && (

                  <div className="row net">

                    <span className="k">Net VAT</span>

                    <span className="v">{formatCents(vatSummary.net_vat_cents)}</span>

                  </div>

                )}

              </div>

            </Card>

          )}

        </>

      )}



      {isLoading && (

        <Card>

          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>

            Loading…

          </div>

        </Card>

      )}

      {error && (

        <Card>

          <div style={{ padding: "32px 0", textAlign: "center" }}>

            <p className="msg-err">Failed to load</p>

          </div>

        </Card>

      )}

    </div>

  );

}


