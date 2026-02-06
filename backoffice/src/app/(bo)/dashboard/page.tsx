import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import KpiNetSales from "@/components/bo/KpiNetSales";
import KpiFulfilledOrdersThisWeek from "@/components/bo/KpiFulfilledOrdersThisWeek";
import KpiVisitorsThisWeek from "@/components/bo/KpiVisitorsThisWeek";
import KpiRevenueAnalytics from "@/components/bo/KpiRevenueAnalytics";
import DashboardRecentSection from "@/components/bo/DashboardRecentSection";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      {/* Row 1 & 2: Cards 1–3 (narrow, right edge aligns with card 5) + Card 6 (tall) | Row 2: Cards 4, 5 */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 auto-rows-min">
        {/* Card 1: 3 cols */}
        <div className="md:col-span-3">
          <KpiNetSales />
        </div>
        {/* Card 2: 3 cols */}
        <div className="md:col-span-3">
          <KpiFulfilledOrdersThisWeek />
        </div>
        {/* Card 3: 3 cols — right edge aligns with card 5 */}
        <div className="md:col-span-3">
          <KpiVisitorsThisWeek />
        </div>

        {/* Card 6: right column, top = row 1 top, bottom = row 2 bottom */}
        <div className="md:col-span-3 md:col-start-10 md:row-span-2">
          <Card className="h-full">
            <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[6]</div>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Top Categories</CardTitle>
                <button className="text-xs text-indigo-600 hover:text-indigo-700">See All</button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex flex-col items-center">
                <div className="h-32 w-32 rounded-full border-8 border-gray-200 border-t-indigo-500 flex items-center justify-center">
                  <div className="text-center">
                    <div className="text-sm font-medium text-gray-900">Total Sales</div>
                    <div className="text-lg font-bold text-gray-900">$3,400,000</div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Card 4: Row 2, 6 cols */}
        <KpiRevenueAnalytics />

        {/* Card 5: Row 2, 3 cols — right edge lines up with card 3 */}
        <Card className="md:col-span-3">
          <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[5]</div>
          <CardHeader>
            <CardTitle>Monthly Target</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center">
              <div className="h-32 w-32 rounded-full border-8 border-gray-200 border-t-indigo-500 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-2xl font-bold text-gray-900">85%</div>
                </div>
              </div>
              <div className="mt-4 text-sm text-gray-600 text-center">
                +8.02% from last month
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Mixed Sizes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Card 7: Active User (Medium, ~4 columns) */}
        <Card className="lg:col-span-4">
          <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[7]</div>
          <CardHeader>
            <CardTitle>Active User</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-900">2,758 Users</div>
            <div className="mt-2 text-sm text-green-600">+8.02% from last month</div>
            <div className="mt-4 space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">United States</span>
                  <span className="text-gray-900 font-medium">36%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500" style={{ width: "36%" }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">United Kingdom</span>
                  <span className="text-gray-900 font-medium">24%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500" style={{ width: "24%" }}></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 8: Conversion Rate (Large, spans ~5 columns) */}
        <Card className="lg:col-span-5">
          <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[8]</div>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Conversion Rate</CardTitle>
              <select className="text-xs border border-gray-300 rounded px-2 py-1 bg-white text-gray-700">
                <option>This Week</option>
              </select>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Product Views</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">25,000</span>
                  <span className="text-xs text-green-600">+9%</span>
                </div>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500" style={{ width: "100%" }}></div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Add to Cart</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">18,500</span>
                  <span className="text-xs text-green-600">+5%</span>
                </div>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500" style={{ width: "74%" }}></div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card 9: Traffic Sources (Small, ~3 columns) */}
        <Card className="lg:col-span-3">
          <div className="absolute top-3 right-3 text-xs font-medium text-gray-400">[9]</div>
          <CardHeader>
            <CardTitle>Traffic Sources</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Direct Traffic</span>
                  <span className="text-gray-900 font-medium">40%</span>
                </div>
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500" style={{ width: "40%" }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-600">Organic Search</span>
                  <span className="text-gray-900 font-medium">30%</span>
                </div>
                <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500" style={{ width: "30%" }}></div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 4: Recent Orders + Recent Activity */}
      <DashboardRecentSection />
    </div>
  );
}
