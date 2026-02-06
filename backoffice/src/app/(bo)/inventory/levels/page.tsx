"use client";

import { useEffect, useState } from "react";
import { Search, RefreshCw, AlertTriangle } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { getInventoryLevels, type StockLevelItem } from "@/lib/inventory";
import Link from "next/link";

export default function InventoryLevelsPage() {
  const [filters, setFilters] = useState<{
    q?: string;
    location_id?: string;
    is_active?: boolean;
    low_stock?: boolean;
    negative?: boolean;
  }>({});
  const [levels, setLevels] = useState<StockLevelItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchLevels = async () => {
    setIsLoading(true);
    const { status, data } = await getInventoryLevels({
      ...filters,
      page,
      ordering: "-last_movement_at",
    });
    if (status === 200 && data) {
      setLevels(data.results);
      setTotalCount(data.count);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchLevels();
  }, [filters, page]);

  const handleSearch = () => {
    setFilters((prev) => ({ ...prev, q: searchQuery || undefined }));
    setPage(1);
  };

  const toggleFilter = (key: keyof typeof filters, value: boolean) => {
    setFilters((prev) => ({ ...prev, [key]: prev[key] ? undefined : value }));
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Levels"
        subtitle="View and manage inventory levels"
        right={
          <Button variant="secondary" size="sm" onClick={fetchLevels}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        }
      />

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search by product name, SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <Button onClick={handleSearch}>Search</Button>
            <Button
              variant={filters.low_stock ? "default" : "outline"}
              onClick={() => toggleFilter("low_stock", true)}
            >
              <AlertTriangle className="h-4 w-4 mr-1" />
              Low Stock
            </Button>
            <Button
              variant={filters.negative ? "default" : "outline"}
              onClick={() => toggleFilter("negative", true)}
            >
              Negative
            </Button>
            <Button
              variant={filters.is_active === false ? "default" : "outline"}
              onClick={() => toggleFilter("is_active", false)}
            >
              Inactive Products
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : levels.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No stock levels found</div>
          ) : (
            <>
              <DataTable>
                <THead>
                  <TR>
                    <TH>Product</TH>
                    <TH>SKU</TH>
                    <TH>Location</TH>
                    <TH>Quantity</TH>
                    <TH>Available</TH>
                    <TH>Reserved</TH>
                    <TH>Reorder Point</TH>
                    <TH>Last Movement</TH>
                    <TH>Actions</TH>
                  </TR>
                </THead>
                <TBody>
                  {levels.map((level) => (
                    <TR key={level.id}>
                      <TD>
                        <div className="font-medium">{level.product.name}</div>
                        {!level.product.is_active && (
                          <span className="text-xs text-red-500">Inactive</span>
                        )}
                      </TD>
                      <TD className="font-mono text-sm">{level.product.sku || "N/A"}</TD>
                      <TD>{level.location_id}</TD>
                      <TD>
                        <span className={level.quantity < 0 ? "text-red-500 font-medium" : ""}>
                          {level.quantity}
                        </span>
                      </TD>
                      <TD>{level.available_quantity}</TD>
                      <TD>{level.reserved_quantity}</TD>
                      <TD>{level.reorder_point ?? "—"}</TD>
                      <TD>
                        {level.last_movement_at
                          ? new Date(level.last_movement_at).toLocaleDateString()
                          : "Never"}
                      </TD>
                      <TD>
                        <Link href={`/inventory/scan?sku=${level.product.sku || level.product.id}`}>
                          <Button variant="outline" size="sm">
                            Scan
                          </Button>
                        </Link>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  Showing {levels.length} of {totalCount} items
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage((p) => p + 1)}
                    disabled={levels.length < 50}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
