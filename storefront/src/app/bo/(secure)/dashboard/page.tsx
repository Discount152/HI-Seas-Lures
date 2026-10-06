"use client";

import dynamic from "next/dynamic";
import { Download } from "lucide-react";
import DashboardRecentSection from "@/bo/components/DashboardRecentSection";
import { DashboardRangeProvider } from "@/bo/components/DashboardRangeContext";
import DashboardRangeSelector from "@/bo/components/DashboardRangeSelector";
import PageHeader from "@/bo/components/PageHeader";
import { Button } from "@/bo/ui/Button";

const skeleton = (className?: string) => (
  <section className={`card animate-pulse${className ? ` ${className}` : ""}`} style={{ minHeight: 128 }} />
);

const KpiNetSales = dynamic(() => import("@/bo/components/KpiNetSales"), { ssr: false, loading: () => skeleton("col-3") });
const KpiFulfilledOrdersThisWeek = dynamic(() => import("@/bo/components/KpiFulfilledOrdersThisWeek"), { ssr: false, loading: () => skeleton("col-3") });
const KpiVisitorsThisWeek = dynamic(() => import("@/bo/components/KpiVisitorsThisWeek"), { ssr: false, loading: () => skeleton("col-3") });
const KpiRevenueAnalytics = dynamic(() => import("@/bo/components/KpiRevenueAnalytics"), { ssr: false, loading: () => skeleton("col-6") });
const KpiAov = dynamic(() => import("@/bo/components/KpiAov"), { ssr: false, loading: () => skeleton("col-3") });
const KpiTopProducts = dynamic(() => import("@/bo/components/KpiTopProducts"), { ssr: false, loading: () => skeleton("col-tall") });
const KpiUniqueCustomers = dynamic(() => import("@/bo/components/KpiUniqueCustomers"), { ssr: false, loading: () => skeleton("col-3") });
const KpiDiscounts = dynamic(() => import("@/bo/components/KpiDiscounts"), { ssr: false, loading: () => skeleton("col-3") });
const KpiTopShippingCountries = dynamic(() => import("@/bo/components/KpiTopShippingCountries"), { ssr: false, loading: () => skeleton("col-3") });
const KpiLowStock = dynamic(() => import("@/bo/components/KpiLowStock"), { ssr: false, loading: () => skeleton("col-6") });

export default function DashboardPage() {
  return (
    <DashboardRangeProvider>
      <PageHeader
        title="Dashboard"
        subtitle="Store performance overview · sample data"
        right={
          <div className="head-actions">
            <DashboardRangeSelector />
            <Button variant="ghost" size="sm">
              <Download strokeWidth={1.9} />
              Export
            </Button>
          </div>
        }
      />

      <div className="grid">
        <KpiNetSales className="col-3" />
        <KpiFulfilledOrdersThisWeek className="col-3" />
        <KpiVisitorsThisWeek className="col-3" />
        <KpiTopProducts className="col-tall" />
        <KpiRevenueAnalytics className="col-6" />
        <KpiAov className="col-3" />
        <KpiUniqueCustomers className="col-3" />
        <KpiDiscounts className="col-3" />
        <KpiTopShippingCountries className="col-3" />
        <KpiLowStock className="col-6" />
      </div>

      <DashboardRecentSection />

      <div className="footnote">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 16v-4M12 8h.01" strokeLinecap="round" />
        </svg>
        Fine-tune direction mockup · sample data · faithful to the real back office shell + dashboard
      </div>
    </DashboardRangeProvider>
  );
}
