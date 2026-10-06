"use client";

import { useSearchParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import PageHeader from "@/bo/components/PageHeader";
import { InventoryScan } from "@/bo/components/InventoryScan";

export default function InventoryScanPage() {
  const searchParams = useSearchParams();
  const sku = searchParams.get("sku") || undefined;

  return (
    <div>
      <PageHeader title="QR Scanner" subtitle="Scan QR codes to update inventory" />
      <InventoryScan initialSku={sku} />
      <Link href="/bo/inventory" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Inventory
      </Link>
    </div>
  );
}
