"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, RefreshCw, ExternalLink, Users, Info } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import BoKpiMini from "@/bo/components/BoKpiMini";
import { Button } from "@/bo/ui/Button";
import StatusPill from "@/bo/ui/StatusPill";
import { TBody, THead, TD, TH, TR } from "@/bo/ui/Table";
import { CustomerDetailDrawer } from "@/bo/components/CustomerDetailDrawer";
import { getCustomersList, getCustomersSummary, type CustomerListItem, type CustomersSummaryResponse } from "@/bo/lib/metrics";
import { storefrontBaseUrl } from "@/bo/lib/urls";
import { useCurrency } from "@/bo/contexts/CurrencyContext";
import { EmptyState } from "@/bo/ui/EmptyState";
import { useDebounce } from "@/bo/hooks/useDebounce";

function formatCustomerType(customer: CustomerListItem) {
  if (customer.is_member) {
    return <StatusPill tone="teal">Member</StatusPill>;
  }
  if (customer.user_id) {
    return <StatusPill tone="neutral" dot={false}>Registered</StatusPill>;
  }
  return (
    <span className="pill neutral" style={{ color: "var(--muted-2)" }}>
      Guest
    </span>
  );
}

export default function CustomersPage() {
  const { formatCents } = useCurrency();
  const [filters, setFilters] = useState<{ q?: string; user_type?: string; is_member?: string }>({});
  const [customers, setCustomers] = useState<CustomerListItem[]>([]);
  const [summary, setSummary] = useState<CustomersSummaryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [numPages, setNumPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedCustomerEmailKey, setSelectedCustomerEmailKey] = useState<string | null>(null);

  const debouncedSearchQuery = useDebounce(filters.q, 400);

  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(false);
    const { status, data } = await getCustomersList({ ...filters, q: debouncedSearchQuery, page });
    if (status === 200 && data) {
      setCustomers(data.results);
      setTotalCount(data.count);
      setNumPages(data.num_pages);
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
    <div>
      <PageHeader
        title="Customers"
        subtitle="Customer analytics and management"
        right={
          <>
            <a
              href={storefrontBaseUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost"
            >
              <ExternalLink strokeWidth={1.9} />
              View storefront
            </a>
            <Button variant="primary" size="sm" onClick={() => { fetchCustomers(); fetchSummary(); }}>
              <RefreshCw strokeWidth={2} />
              Refresh
            </Button>
          </>
        }
      />

      {summary?.kpis != null && (
        <div className="kpi-strip">
          <BoKpiMini label="Unique customers" value={summary.kpis.unique_customers.toLocaleString()} />
          <BoKpiMini label="New" value={summary.kpis.new_customers.toLocaleString()} />
          <BoKpiMini label="Returning" value={summary.kpis.returning_customers.toLocaleString()} />
          <BoKpiMini
            label="Repeat rate"
            value={summary.kpis.repeat_purchase_rate != null ? `${(summary.kpis.repeat_purchase_rate * 100).toFixed(1)}%` : "—"}
          />
          <BoKpiMini
            label="Avg orders / customer"
            value={summary.kpis.avg_orders_per_customer != null ? summary.kpis.avg_orders_per_customer.toFixed(1) : "—"}
          />
          <BoKpiMini
            label="Avg. lifetime value"
            value={summary.kpis.avg_lifetime_spend_cents != null ? formatCents(summary.kpis.avg_lifetime_spend_cents) : "—"}
          />
        </div>
      )}

      <div className="toolbar">
        <div className="filters">
          <div className="field">
            <label>Search</label>
            <div className="with-icon">
              <Search strokeWidth={2} aria-hidden />
              <input
                type="text"
                value={filters.q || ""}
                onChange={(e) => {
                  setFilters((prev) => ({ ...prev, q: e.target.value || undefined }));
                  setPage(1);
                }}
                placeholder="Email, name…"
              />
            </div>
          </div>
          <div className="field">
            <label>Customer type</label>
            <select
              value={filters.user_type || ""}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, user_type: e.target.value || undefined }));
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="registered">Registered</option>
              <option value="guest">Guest</option>
            </select>
          </div>
          <div className="field">
            <label>Member</label>
            <select
              value={filters.is_member || ""}
              onChange={(e) => {
                setFilters((prev) => ({ ...prev, is_member: e.target.value || undefined }));
                setPage(1);
              }}
            >
              <option value="">All</option>
              <option value="true">Members</option>
              <option value="false">Non-members</option>
            </select>
          </div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-head">
          <div className="t">
            Customers <span>({totalCount.toLocaleString()})</span>
          </div>
        </div>

        {isLoading ? (
          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>Loading…</div>
        ) : error ? (
          <div style={{ padding: "48px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
            <p className="msg-err">Failed to load customers</p>
            <Button variant="ghost" size="sm" onClick={() => fetchCustomers()}>
              Retry
            </Button>
          </div>
        ) : customers.length === 0 ? (
          <EmptyState icon={Users} title="No customers found" description="Customers will appear here once they place orders or sign up." />
        ) : (
          <>
            <div className="table-scroll">
              <table className="data">
                <THead>
                  <tr>
                    <th>Customer</th>
                    <TH align="center" style={{ width: 130 }}>Lifetime orders</TH>
                    <TH align="right" style={{ width: 140 }}>Lifetime spend</TH>
                    <TH align="right" style={{ width: 110 }}>AOV</TH>
                    <th style={{ width: 140 }}>Last order</th>
                    <th style={{ width: 150 }}>Type</th>
                  </tr>
                </THead>
                <TBody>
                  {customers.map((customer) => (
                    <TR
                      key={customer.email_key}
                      onClick={() => setSelectedCustomerEmailKey(customer.email_key)}
                    >
                      <TD>
                        {customer.user_id ? (
                          <div className="cell-strong">{customer.email}</div>
                        ) : (
                          <>
                            <div className="cell-strong">Guest checkout</div>
                            <div className="cell-sub">{customer.email}</div>
                          </>
                        )}
                      </TD>
                      <TD align="center" className="num">
                        {customer.lifetime_orders_count}
                      </TD>
                      <TD align="right" className="cell-strong">
                        {formatCents(customer.lifetime_spend_cents)}
                      </TD>
                      <TD align="right">{formatCents(customer.aov_cents)}</TD>
                      <TD subtle>
                        {customer.last_order_date
                          ? new Date(customer.last_order_date).toLocaleDateString(undefined, {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : "—"}
                      </TD>
                      <TD>{formatCustomerType(customer)}</TD>
                    </TR>
                  ))}
                </TBody>
              </table>
            </div>

            <div className="pager">
              <div className="info">
                Page <b>{page}</b> of <b>{numPages}</b> · <b>{totalCount.toLocaleString()}</b> customer{totalCount !== 1 ? "s" : ""}
              </div>
              <div className="btns">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  Previous
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page >= numPages}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="footnote">
        <Info strokeWidth={1.9} />
        Click any row to open the customer profile with lifetime stats, order history, and saved addresses
      </div>

      <CustomerDetailDrawer
        emailKey={selectedCustomerEmailKey}
        isOpen={selectedCustomerEmailKey !== null}
        onClose={() => setSelectedCustomerEmailKey(null)}
      />
    </div>
  );
}
