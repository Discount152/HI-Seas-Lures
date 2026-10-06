"use client";



import { useCallback, useMemo, useState } from "react";

import Link from "next/link";

import { RefreshCw, ExternalLink, Percent, Info } from "lucide-react";

import PageHeader from "@/bo/components/PageHeader";

import BoKpiMini from "@/bo/components/BoKpiMini";

import { Card, CardDescription, CardHeader, CardTitle } from "@/bo/ui/Card";

import { Button } from "@/bo/ui/Button";

import { getDiscountsSummary, type DiscountsSummaryResponse } from "@/bo/lib/metrics";

import { storefrontBaseUrl } from "@/bo/lib/urls";

import { useCurrency } from "@/bo/contexts/CurrencyContext";

import { polyline } from "@/bo/lib/chart-utils";

import { useBoFetch } from "@/bo/lib/useBoFetch";



const RANGE_OPTIONS = [

  { key: "7d", label: "7d" },

  { key: "14d", label: "14d" },

  { key: "30d", label: "30d" },

  { key: "90d", label: "90d" },

] as const;



function rangeLabel(key: string): string {

  return RANGE_OPTIONS.find((o) => o.key === key)?.label ?? key;

}



/** Phase 4: Marketing & Promotions — coupon/discount usage (reuses discounts summary). */

export default function MarketingPage() {

  const { formatCents } = useCurrency();

  const [range, setRange] = useState("30d");

  const fetcher = useCallback(

    () => getDiscountsSummary({ range }),

    [range]

  );

  const { data: summary, isLoading, error, refetch } = useBoFetch<DiscountsSummaryResponse>({ fetcher });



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



  return (

    <div>

      <PageHeader

        title="Marketing"

        subtitle="Promotions and discount impact · sample data"

        right={

          <>

            <Link href="/bo/discounts">

              <Button variant="ghost" size="sm">

                <Percent strokeWidth={1.9} />

                Discounts detail

              </Button>

            </Link>

            <a href={storefrontBaseUrl()} target="_blank" rel="noopener noreferrer">

              <Button variant="ghost" size="sm">

                <ExternalLink strokeWidth={1.9} />

                View storefront

              </Button>

            </a>

            <Button variant="primary" size="sm" onClick={refetch}>

              <RefreshCw strokeWidth={2} />

              Refresh

            </Button>

          </>

        }

      />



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

            No discount data yet. Data will appear once you have paid orders with discounts in the selected period.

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

                <CardTitle>Discount over time</CardTitle>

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

                <CardTitle>Discounted share over time</CardTitle>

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

            Loading…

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

              No discount analytics available. This may be because there&apos;s no data yet or the server couldn&apos;t be reached.

            </span>

            <Button variant="secondary" size="sm" onClick={refetch}>

              <RefreshCw />

              Try again

            </Button>

          </div>

        </Card>

      )}



      <div className="footnote">

        <Info strokeWidth={1.9} />

        Marketing summarizes discount/coupon impact; full promotion management lives in Discounts

      </div>

    </div>

  );

}


