"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, ExternalLink, Users } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { CustomerDetailDrawer } from "@/components/bo/CustomerDetailDrawer";
import { getCustomersList, getCustomersSummary, type CustomerListItem, type CustomersSummaryResponse } from "@/lib/metrics";
import { storefrontBaseUrl } from "@/lib/django";
import { useCurrency } from "@/contexts/CurrencyContext";
import { EmptyState } from "@/components/ui/EmptyState";
import { useDebounce } from "@/hooks/useDebounce";

export default function CustomersPage() {
  const { formatCents } = useCurrency();
  const [filters, setFilters] = useState<{ q?: string; user_type?: string; is_member?: string }>({});
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [summary, setSummary] = useState<CustomersSummaryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedCustomerEmailKey, setSelectedCustomerEmailKey] = useState<string | null>(null);

  // Debounce search query to avoid excessive API calls
  const debouncedSearchQuery = useDebounce(filters.q, 400);

  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(false);
    const { status, data } = await getCustomersList({ ...filters, q: debouncedSearchQuery, page });
    if (status === 200 && data) {
      setCustomers(data.results);
      setTotalCount(data.count);
    } else {
      setError(true);
    }
    setIsLoading(false);
  }, [filters, debouncedSearchQuery, page]);

  const fetchSummary = useCallback(async () => {
    const { status, data } = await getCustomersSummary({});
    if (status === 200 && data) {
      setSummary(data);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchCustomers());
  }, [fetchCustomers]);

  useEffect(() => {
    queueMicrotask(() => fetchSummary());
  }, [fetchSummary]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        subtitle="Customer analytics and management"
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
            <Button variant="secondary" size="sm" onClick={() => { fetchCustomers(); fetchSummary(); }}>
              <RefreshCw className="h-4 w-4 mr-1" />
              Refresh
            </Button>
          </div>
        }
      />

      {/* Summary KPIs — Phase 2: new vs returning, CLV, retention */}
      {summary?.kpis != null && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Unique customers</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.kpis.unique_customers.toLocaleString()}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">New</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.kpis.new_customers.toLocaleString()}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Returning</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.kpis.returning_customers.toLocaleString()}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Repeat rate</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.kpis.repeat_purchase_rate != null ? `${(summary.kpis.repeat_purchase_rate * 100).toFixed(1)}%` : "—"}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Avg orders/customer</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.kpis.avg_orders_per_customer != null ? summary.kpis.avg_orders_per_customer.toFixed(1) : "—"}</div></CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle className="text-xs font-medium text-gray-500">Avg. lifetime value</CardTitle></CardHeader>
            <CardContent><div className="text-xl font-bold text-gray-900">{summary.kpis.avg_lifetime_spend_cents != null ? formatCents(summary.kpis.avg_lifetime_spend_cents) : "—"}</div></CardContent>
          </Card>
        </div>
      )}

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs text-gray-600 mb-1">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                  type="text"
                  value={filters.q || ""}
                  onChange={(e) => {
                    setFilters((prev) => ({ ...prev, q: e.target.value || undefined }));
                    setPage(1);
                  }}
                  placeholder="Email, name..."
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">User Type</label>
              <select
                value={filters.user_type || ""}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, user_type: e.target.value || undefined }));
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All</option>
                <option value="registered">Registered</option>
                <option value="guest">Guest</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Member</label>
              <select
                value={filters.is_member || ""}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, is_member: e.target.value || undefined }));
                  setPage(1);
                }}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
              >
                <option value="">All</option>
                <option value="true">Members</option>
                <option value="false">Non-Members</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* KPIs */}
      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Unique Customers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{summary.kpis.unique_customers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">New Customers</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{summary.kpis.new_customers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Returning</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{summary.kpis.returning_customers}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Repeat Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{(summary.kpis.repeat_purchase_rate * 100).toFixed(1)}%</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Avg Orders/Customer</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{summary.kpis.avg_orders_per_customer.toFixed(1)}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Customers Table */}
      <Card>
        <CardHeader>
          <CardTitle>Customers ({totalCount})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="text-center text-gray-500 py-12">Loading…</div>
          ) : error ? (
            <div className="text-center text-red-600 py-12">Failed to load customers</div>
          ) : customers.length === 0 ? (
            <EmptyState icon={Users} title="No customers found" description="Customers will appear here once they place orders or sign up." />
          ) : (
            <>
              <DataTable>
                <THead>
                  <TH>Email</TH>
                  <TH align="center" className="w-[120px]">Lifetime Orders</TH>
                  <TH align="right" className="w-[140px]">Lifetime Spend</TH>
                  <TH align="right" className="w-[120px]">AOV</TH>
                  <TH className="w-[140px]">Last Order</TH>
                  <TH className="w-[120px]">Type</TH>
                </THead>
                <TBody>
                  {customers.map((customer) => (
                    <TR
                      key={customer.email_key}
                      onClick={() => setSelectedCustomerEmailKey(customer.email_key)}
                    >
                      <TD className="font-medium">{customer.email}</TD>
                      <TD align="center">{customer.lifetime_orders_count}</TD>
                      <TD align="right" className="font-medium">
                        {formatCents(customer.lifetime_spend_cents)}
                      </TD>
                      <TD align="right">{formatCents(customer.aov_cents)}</TD>
                      <TD subtle>
                        {customer.last_order_date ? new Date(customer.last_order_date).toLocaleDateString() : "—"}
                      </TD>
                      <TD>
                        <div className="text-sm">
                          {customer.user_id ? (
                            <span className="text-gray-600">Registered</span>
                          ) : (
                            <span className="text-gray-500">Guest</span>
                          )}
                          {customer.is_member && <span className="ml-2 text-indigo-600">Member</span>}
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>

              {/* Pagination */}
              <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Page {page} of {Math.ceil(totalCount / 50)}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={customers.length < 50}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Customer Detail Drawer */}
      <CustomerDetailDrawer
        emailKey={selectedCustomerEmailKey}
        isOpen={selectedCustomerEmailKey !== null}
        onClose={() => setSelectedCustomerEmailKey(null)}
      />
    </div>
  );
}
