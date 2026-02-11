import KpiNetSales from "@/components/bo/KpiNetSales";
import KpiFulfilledOrdersThisWeek from "@/components/bo/KpiFulfilledOrdersThisWeek";
import KpiVisitorsThisWeek from "@/components/bo/KpiVisitorsThisWeek";
import KpiRevenueAnalytics from "@/components/bo/KpiRevenueAnalytics";
import KpiAov from "@/components/bo/KpiAov";
import KpiTopProducts from "@/components/bo/KpiTopProducts";
import KpiUniqueCustomers from "@/components/bo/KpiUniqueCustomers";
import KpiDiscounts from "@/components/bo/KpiDiscounts";
import KpiTopShippingCountries from "@/components/bo/KpiTopShippingCountries";
import DashboardRecentSection from "@/components/bo/DashboardRecentSection";
import { DashboardRangeProvider } from "@/components/bo/DashboardRangeContext";
import DashboardRangeSelector from "@/components/bo/DashboardRangeSelector";
import PageHeader from "@/components/bo/PageHeader";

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

      {/* Row 3: Unique Customers, Discounts, Top Shipping Countries */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6">
        <div className="lg:col-span-4">
          <KpiUniqueCustomers />
        </div>
        <div className="lg:col-span-5">
          <KpiDiscounts />
        </div>
        <div className="lg:col-span-3">
          <KpiTopShippingCountries />
        </div>
      </div>

      {/* Row 4: Recent Orders + Recent Activity */}
      <DashboardRecentSection />
    </div>
    </DashboardRangeProvider>
  );
}
