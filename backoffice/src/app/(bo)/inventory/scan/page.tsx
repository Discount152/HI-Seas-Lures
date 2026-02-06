"use client";

import { useSearchParams } from "next/navigation";
import PageHeader from "@/components/bo/PageHeader";
import { InventoryScan } from "@/components/bo/InventoryScan";

export default function InventoryScanPage() {
  const searchParams = useSearchParams();
  const sku = searchParams.get("sku") || undefined;

  return (
    <div className="space-y-6">
      <PageHeader title="QR Scanner" subtitle="Scan QR codes to update inventory" />
      <InventoryScan initialSku={sku} />
    </div>
  );
}
