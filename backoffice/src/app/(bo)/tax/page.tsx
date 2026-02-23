"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  getFinanceVatSummary,
  getFinanceVatExportUrl,
  getTaxCalendar,
  type FinanceVatSummaryResponse,
  type TaxDeadlineItem,
} from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";

/** Tax (VAT) report and export for VAT return. P1: tax calendar. */
export default function TaxPage() {
  const { formatCents } = useCurrency();
  const [data, setData] = useState<FinanceVatSummaryResponse | null>(null);
  const [deadlines, setDeadlines] = useState<TaxDeadlineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [range, setRange] = useState("30d");

  const fetchVat = useCallback(async () => {
    setLoading(true);
    setError(false);
    const [vatRes, calRes] = await Promise.all([
      getFinanceVatSummary({ range }),
      getTaxCalendar({ days_ahead: 90 }),
    ]);
    if (vatRes.status === 200 && vatRes.data) setData(vatRes.data);
    else setError(true);
    if (calRes.status === 200 && calRes.data) setDeadlines(calRes.data.results);
    else setDeadlines([]);
    setLoading(false);
  }, [range]);

  useEffect(() => {
    queueMicrotask(() => fetchVat());
  }, [fetchVat]);

  const exportUrl = getFinanceVatExportUrl({ range });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tax"
        subtitle="VAT report and export for VAT return (BTW)"
        right={
          <div className="flex items-center gap-2">
            <select
              value={range}
              onChange={(e) => setRange(e.target.value)}
              className="text-sm border border-gray-300 rounded px-2 py-1.5 bg-white"
            >
              <option value="7d">7 days</option>
              <option value="14d">14 days</option>
              <option value="30d">30 days</option>
              <option value="90d">90 days</option>
            </select>
            <Button variant="secondary" size="sm" onClick={fetchVat}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
            <Button variant="secondary" size="sm" asChild>
              <a href={exportUrl} download target="_blank" rel="noopener noreferrer">
                <Download className="h-4 w-4 mr-1" />
                Export for VAT return
              </a>
            </Button>
          </div>
        }
      />

      {data && (
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">
              VAT summary — {data.period.start} to {data.period.end}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {data.by_rate.map((r) => (
                <div key={r.rate} className="rounded-lg border border-gray-200 p-3">
                  <div className="text-xs font-medium text-gray-500">VAT {r.rate}%</div>
                  <div className="text-lg font-semibold text-gray-900">{formatCents(r.turnover_cents)} turnover</div>
                  <div className="text-sm text-gray-600">{formatCents(r.vat_cents)} VAT</div>
                </div>
              ))}
            </div>
            <div className="pt-2 border-t border-gray-200 space-y-1">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Total turnover</span>
                <span className="font-semibold">{formatCents(data.total_turnover_cents)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">VAT collected (sales)</span>
                <span className="font-semibold">{formatCents(data.total_vat_cents)}</span>
              </div>
              {"deductible_vat_cents" in data && (
                <div className="flex justify-between items-center">
                  <span className="font-medium text-gray-700">VAT deductible (purchases)</span>
                  <span className="font-semibold">−{formatCents(data.deductible_vat_cents)}</span>
                </div>
              )}
              {"net_vat_cents" in data && (
                <div className="flex justify-between items-center pt-2 border-t border-gray-200">
                  <span className="font-medium text-gray-900">Net VAT</span>
                  <span className="font-bold">{formatCents(data.net_vat_cents)}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {loading && (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-gray-500">Loading…</div>
          </CardContent>
        </Card>
      )}
      {error && (
        <Card>
          <CardContent className="py-12">
            <div className="text-center text-red-600">Failed to load VAT summary</div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Tax calendar (next 90 days)</CardTitle>
        </CardHeader>
        <CardContent>
          {deadlines.length === 0 ? (
            <p className="text-sm text-gray-500">
              No upcoming deadlines configured. Add deadlines in the database (bo_tax_deadline) or via admin to see them here.
            </p>
          ) : (
            <ul className="space-y-2">
              {deadlines.map((d) => (
                <li key={d.id} className="flex justify-between items-center text-sm">
                  <span className="font-medium">{d.label}</span>
                  <span className="text-gray-600">
                    Due {new Date(d.due_date).toLocaleDateString()}
                    {d.reminder_days > 0 && ` (remind ${d.reminder_days} days before)`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
