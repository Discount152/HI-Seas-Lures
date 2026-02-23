"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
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
} from "@/lib/metrics";
import { djangoBaseUrl } from "@/lib/django";
import { polyline } from "@/lib/chart-utils";
import { useCurrency } from "@/contexts/CurrencyContext";

/** Phase 5: Finance & Accounting — revenue, COGS, gross profit, VAT, ledger, receivables. */
export default function FinancePage() {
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

  const chartData = useMemo(() => {
    if (!summary?.series_daily?.length) return null;
    const width = 640;
    const height = 200;
    const pad = 12;
    const values = summary.series_daily.map((d) => d.revenue_cents);
    return { width, height, pad, line: polyline(values, width, height, pad) };
  }, [summary]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance"
        subtitle="Revenue, COGS, and gross profit (COGS/expense data when available)"
        right={
          <Button variant="secondary" size="sm" onClick={fetchSummary}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        }
      />

      {summary && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            <Card>
              <CardHeader><CardTitle className="text-sm">Revenue</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.revenue_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">COGS</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.cogs_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Gross profit</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.gross_profit_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Tax</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{formatCents(summary.kpis.tax_cents)}</div></CardContent>
            </Card>
            <Card>
              <CardHeader><CardTitle className="text-sm">Orders</CardTitle></CardHeader>
              <CardContent><div className="text-2xl font-bold text-gray-900">{summary.kpis.orders_count.toLocaleString()}</div></CardContent>
            </Card>
          </div>

          {chartData && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Revenue over time</CardTitle>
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
                    <line x1={chartData.pad} y1={chartData.height - chartData.pad} x2={chartData.width - chartData.pad} y2={chartData.height - chartData.pad} stroke="rgb(229 231 235)" strokeWidth="1" />
                    <polyline points={chartData.line} fill="none" stroke="rgb(var(--accent))" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </CardContent>
            </Card>
          )}

          {ledgerSummary && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ledger summary ({ledgerSummary.period.start} – {ledgerSummary.period.end})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                  <div><div className="text-xs text-gray-500">Income</div><div className="font-semibold">{formatCents(ledgerSummary.income_cents)}</div></div>
                  <div><div className="text-xs text-gray-500">Expenses</div><div className="font-semibold">{formatCents(ledgerSummary.expenses_cents)}</div></div>
                  <div><div className="text-xs text-gray-500">VAT collected</div><div className="font-semibold">{formatCents(ledgerSummary.vat_collected_cents)}</div></div>
                  <div><div className="text-xs text-gray-500">VAT deductible</div><div className="font-semibold">{formatCents(ledgerSummary.vat_deductible_cents)}</div></div>
                  <div><div className="text-xs text-gray-500">Net VAT</div><div className="font-semibold">{formatCents(ledgerSummary.net_vat_cents)}</div></div>
                  <div><div className="text-xs text-gray-500">Profit-relevant</div><div className="font-bold">{formatCents(ledgerSummary.profit_relevant_cents)}</div></div>
                </div>
              </CardContent>
            </Card>
          )}

          {receivables && receivables.count > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Receivables</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-between">
                <div>
                  <div className="font-semibold">{formatCents(receivables.total_due_cents)}</div>
                  <div className="text-sm text-gray-500">{receivables.count} unpaid order{receivables.count !== 1 ? "s" : ""}</div>
                </div>
                <Button variant="secondary" size="sm" asChild>
                  <Link href="/orders?status=pending">View receivables</Link>
                </Button>
              </CardContent>
            </Card>
          )}

          {vatSummary && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm">VAT breakdown ({vatSummary.period.start} – {vatSummary.period.end})</CardTitle>
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" asChild>
                      <a href={`${djangoBaseUrl()}/bo/api/orders/export.csv?range=${range}`} download target="_blank" rel="noopener noreferrer">
                        Export for reconciliation
                      </a>
                    </Button>
                    <Button variant="secondary" size="sm" asChild>
                      <a href={getFinanceVatExportUrl({ range })} download target="_blank" rel="noopener noreferrer">
                        <Download className="h-4 w-4 mr-1" />
                        Export VAT report
                      </a>
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {vatSummary.by_rate.map((r) => (
                    <div key={r.rate} className="rounded border border-gray-200 p-2">
                      <div className="text-xs text-gray-500">VAT {r.rate}%</div>
                      <div className="font-semibold">{formatCents(r.turnover_cents)}</div>
                      <div className="text-sm text-gray-600">{formatCents(r.vat_cents)} VAT</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 pt-3 border-t border-gray-200 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span className="font-medium text-gray-700">VAT collected (sales)</span>
                    <span className="font-semibold">{formatCents(vatSummary.total_vat_cents)}</span>
                  </div>
                  {vatSummary.deductible_vat_cents != null && (
                    <div className="flex justify-between">
                      <span className="font-medium text-gray-700">VAT deductible (purchases)</span>
                      <span className="font-semibold">−{formatCents(vatSummary.deductible_vat_cents)}</span>
                    </div>
                  )}
                  {vatSummary.net_vat_cents != null && (
                    <div className="flex justify-between pt-2 border-t border-gray-200">
                      <span className="font-medium text-gray-900">Net VAT</span>
                      <span className="font-bold">{formatCents(vatSummary.net_vat_cents)}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {isLoading && <Card><CardContent className="py-12"><div className="text-center text-gray-500">Loading…</div></CardContent></Card>}
      {error && <Card><CardContent className="py-12"><div className="text-center text-red-600">Failed to load</div></CardContent></Card>}
    </div>
  );
}
