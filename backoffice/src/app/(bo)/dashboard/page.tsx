"use client";

import dynamic from "next/dynamic";
import DashboardRecentSection from "@/components/bo/DashboardRecentSection";
import { DashboardRangeProvider } from "@/components/bo/DashboardRangeContext";
import DashboardRangeSelector from "@/components/bo/DashboardRangeSelector";
import PageHeader from "@/components/bo/PageHeader";

const skeleton = () => <div className="card animate-pulse" style={{ minHeight: 128 }} />;

const KpiNetSales = dynamic(() => import("@/components/bo/KpiNetSales"), { ssr: false, loading: skeleton });
const KpiFulfilledOrdersThisWeek = dynamic(() => import("@/components/bo/KpiFulfilledOrdersThisWeek"), { ssr: false, loading: skeleton });
const KpiVisitorsThisWeek = dynamic(() => import("@/components/bo/KpiVisitorsThisWeek"), { ssr: false, loading: skeleton });
const KpiRevenueAnalytics = dynamic(() => import("@/components/bo/KpiRevenueAnalytics"), { ssr: false, loading: skeleton });
const KpiAov = dynamic(() => import("@/components/bo/KpiAov"), { ssr: false, loading: skeleton });
const KpiTopProducts = dynamic(() => import("@/components/bo/KpiTopProducts"), { ssr: false, loading: skeleton });
const KpiUniqueCustomers = dynamic(() => import("@/components/bo/KpiUniqueCustomers"), { ssr: false, loading: skeleton });
const KpiDiscounts = dynamic(() => import("@/components/bo/KpiDiscounts"), { ssr: false, loading: skeleton });
const KpiTopShippingCountries = dynamic(() => import("@/components/bo/KpiTopShippingCountries"), { ssr: false, loading: skeleton });
const KpiLowStock = dynamic(() => import("@/components/bo/KpiLowStock"), { ssr: false, loading: skeleton });

export default function DashboardPage() {
  return (
    <DashboardRangeProvider>
      <PageHeader title="Dashboard" subtitle="Store performance at a glance · sample data" right={<DashboardRangeSelector />} />

      <div className="grid">
        <div className="col-3">
          <KpiNetSales />
        </div>
        <div className="col-3">
          <KpiFulfilledOrdersThisWeek />
        </div>
        <div className="col-3">
          <KpiVisitorsThisWeek />
        </div>
        <div className="col-3 col-tall">
          <KpiTopProducts />
        </div>
        <div className="col-6">
          <KpiRevenueAnalytics />
        </div>
        <div className="col-3">
          <KpiAov />
        </div>
        <div className="col-3">
          <KpiUniqueCustomers />
        </div>
        <div className="col-3">
          <KpiDiscounts />
        </div>
        <div className="col-3">
          <KpiTopShippingCountries />
        </div>
        <div className="col-3">
          <KpiLowStock />
        </div>
      </div>

      <DashboardRecentSection />

      <div className="footnote">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
        </svg>
        KPI cards respect the date range selector · sample data
      </div>
    </DashboardRangeProvider>
  );
}
