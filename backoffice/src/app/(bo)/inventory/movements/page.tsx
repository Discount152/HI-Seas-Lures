"use client";

import { useEffect, useState } from "react";
import { Search, RefreshCw, Calendar } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { DataTable, TBody, THead, TD, TH, TR } from "@/components/ui/Table";
import { getInventoryMovements, type StockMovementItem, type MovementType } from "@/lib/inventory";

const MOVEMENT_TYPE_LABELS: Record<MovementType, string> = {
  adjustment: "Adjustment",
  sale: "Sale",
  cycle_count: "Cycle Count",
  receipt: "Receipt",
  return: "Return",
  transfer: "Transfer",
  damage: "Damage",
};

export default function InventoryMovementsPage() {
  const [filters, setFilters] = useState<{
    q?: string;
    movement_type?: MovementType;
    location_id?: string;
    date_from?: string;
    date_to?: string;
  }>({});
  const [movements, setMovements] = useState<StockMovementItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchMovements = async () => {
    setIsLoading(true);
    const { status, data } = await getInventoryMovements({
      ...filters,
      sku: searchQuery || undefined,
      page,
      ordering: "-created_at",
    });
    if (status === 200 && data) {
      setMovements(data.results);
      setTotalCount(data.count);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    fetchMovements();
  }, [filters, page]);

  const handleSearch = () => {
    setFilters((prev) => ({ ...prev }));
    setPage(1);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Movements"
        subtitle="Audit trail of all inventory changes"
        right={
          <Button variant="secondary" size="sm" onClick={fetchMovements}>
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
                  placeholder="Search by SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="w-full pl-10 pr-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
                />
              </div>
            </div>
            <select
              value={filters.movement_type || ""}
              onChange={(e) =>
                setFilters((prev) => ({
                  ...prev,
                  movement_type: e.target.value ? (e.target.value as MovementType) : undefined,
                }))
              }
              className="px-3 py-2 border rounded-md"
            >
              <option value="">All Types</option>
              {Object.entries(MOVEMENT_TYPE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <input
              type="date"
              placeholder="From"
              value={filters.date_from || ""}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, date_from: e.target.value || undefined }))
              }
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
            />
            <input
              type="date"
              placeholder="To"
              value={filters.date_to || ""}
              onChange={(e) =>
                setFilters((prev) => ({ ...prev, date_to: e.target.value || undefined }))
              }
              className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white"
            />
            <Button onClick={handleSearch}>Search</Button>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="pt-6">
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : movements.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">No movements found</div>
          ) : (
            <>
              <DataTable>
                <THead>
                  <TR>
                    <TH>Date</TH>
                    <TH>Product</TH>
                    <TH>SKU</TH>
                    <TH>Type</TH>
                    <TH>Delta</TH>
                    <TH>Before</TH>
                    <TH>After</TH>
                    <TH>User</TH>
                    <TH>Notes</TH>
                  </TR>
                </THead>
                <TBody>
                  {movements.map((movement) => (
                    <TR key={movement.movement_id}>
                      <TD className="text-sm">{formatDate(movement.created_at)}</TD>
                      <TD className="font-medium">{movement.product.name}</TD>
                      <TD className="font-mono text-sm">{movement.product.sku || "N/A"}</TD>
                      <TD>
                        <span className="px-2 py-1 text-xs rounded bg-blue-100 text-blue-800">
                          {MOVEMENT_TYPE_LABELS[movement.movement_type]}
                        </span>
                      </TD>
                      <TD>
                        <span
                          className={
                            movement.quantity_delta >= 0
                              ? "text-green-600 font-medium"
                              : "text-red-600 font-medium"
                          }
                        >
                          {movement.quantity_delta >= 0 ? "+" : ""}
                          {movement.quantity_delta}
                        </span>
                      </TD>
                      <TD>{movement.quantity_before}</TD>
                      <TD className="font-medium">{movement.quantity_after}</TD>
                      <TD className="text-sm">{movement.user?.email || "System"}</TD>
                      <TD className="text-sm text-muted-foreground max-w-xs truncate">
                        {movement.notes || "—"}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </DataTable>

              {/* Pagination */}
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  Showing {movements.length} of {totalCount} movements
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
                    disabled={movements.length < 50}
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
