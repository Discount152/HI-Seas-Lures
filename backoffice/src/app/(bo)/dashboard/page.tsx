"use client";

import dynamic from "next/dynamic";
import DashboardRecentSection from "@/components/bo/DashboardRecentSection";
import { DashboardRangeProvider } from "@/components/bo/DashboardRangeContext";
import DashboardRangeSelector from "@/components/bo/DashboardRangeSelector";
import PageHeader from "@/components/bo/PageHeader";

// Lazy load KPI components to improve initial page load performance
const KpiNetSales = dynamic(() => import("@/components/bo/KpiNetSales"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiFulfilledOrdersThisWeek = dynamic(() => import("@/components/bo/KpiFulfilledOrdersThisWeek"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiVisitorsThisWeek = dynamic(() => import("@/components/bo/KpiVisitorsThisWeek"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiRevenueAnalytics = dynamic(() => import("@/components/bo/KpiRevenueAnalytics"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiAov = dynamic(() => import("@/components/bo/KpiAov"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiTopProducts = dynamic(() => import("@/components/bo/KpiTopProducts"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiUniqueCustomers = dynamic(() => import("@/components/bo/KpiUniqueCustomers"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiDiscounts = dynamic(() => import("@/components/bo/KpiDiscounts"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiTopShippingCountries = dynamic(() => import("@/components/bo/KpiTopShippingCountries"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

const KpiLowStock = dynamic(() => import("@/components/bo/KpiLowStock"), {
  ssr: false,
  loading: () => <div className="h-32 bg-gray-100 animate-pulse rounded" />,
});

export default function DashboardPage() {
  return (
    <DashboardRangeProvider>
    <div className="space-y-6 min-w-0 overflow-x-hidden">
      <PageHeader title="Dashboard" right={<DashboardRangeSelector />} />
      {/* Row 1 & 2: Cards 1–3 + Top Products (tall) | Row 2: Revenue Analytics, AOV */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 auto-rows-min">
        <div className="md:col-span-3">
          <KpiNetSales />
        </div>
        <div className="md:col-span-3">
          <KpiFulfilledOrdersThisWeek />
        </div>
        <div className="md:col-span-3">
          <KpiVisitorsThisWeek />
        </div>

        {/* Top Products: right column, spans rows 1–2 */}
        <div className="md:col-span-3 md:col-start-10 md:row-span-2">
          <KpiTopProducts />
        </div>

        {/* Revenue Analytics: Row 2, 6 cols */}
        <KpiRevenueAnalytics />

        {/* AOV: Row 2, 3 cols */}
        <div className="md:col-span-3">
          <KpiAov />
        </div>
      </div>

      {/* Row 3: Unique Customers, Discounts, Top Shipping Countries, Low stock */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <div className="lg:col-span-4">
          <KpiUniqueCustomers />
        </div>
        <div className="lg:col-span-4">
          <KpiDiscounts />
        </div>
        <div className="lg:col-span-2">
          <KpiTopShippingCountries />
        </div>
        <div className="lg:col-span-2">
          <KpiLowStock />
        </div>
      </div>

      {/* Row 4: Recent Orders + Recent Activity */}
      <DashboardRecentSection />
    </div>
    </DashboardRangeProvider>
  );
}
