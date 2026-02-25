"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import {
  getPurchaseDetail,
  getPurchaseDocuments,
  uploadPurchaseDocument,
  PURCHASE_CATEGORIES,
  type PurchaseListItem,
  type OrderDocumentItem,
} from "@/lib/metrics";
import { useCurrency } from "@/contexts/CurrencyContext";
import { mediaUrl } from "@/lib/urls";
import { useWorkersApi, apiGetBlob } from "@/lib/api";
import { usePermissions } from "@/hooks/usePermissions";

export default function PurchaseDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? parseInt(params.id, 10) : NaN;
  const { formatCents } = useCurrency();
  const { can } = usePermissions();
  const workersApi = useWorkersApi();
  const canManage = can("bo.manage_purchases");
  const [purchase, setPurchase] = useState<PurchaseListItem | null>(null);
  const [documents, setDocuments] = useState<OrderDocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const fetchDetail = useCallback(async () => {
    if (!id || isNaN(id)) return;
    const { status, data } = await getPurchaseDetail(id);
    if (status === 200 && data) setPurchase(data);
    else setPurchase(null);
  }, [id]);

  const fetchDocuments = useCallback(async () => {
    if (!id || isNaN(id)) return;
    const { status, data } = await getPurchaseDocuments(id);
    if (status === 200 && data) setDocuments(data.results);
    else setDocuments([]);
  }, [id]);

  useEffect(() => {
    setLoading(true);
    fetchDetail().finally(() => setLoading(false));
  }, [fetchDetail]);

  useEffect(() => {
    if (purchase) fetchDocuments();
  }, [purchase, fetchDocuments]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;
    setUploading(true);
    const { status, data } = await uploadPurchaseDocument(id, file, "receipt");
    if (status === 201 && data) setDocuments((prev) => [data, ...prev]);
    setUploading(false);
    e.target.value = "";
  };

  if (loading || !purchase) {
    return (
      <div className="space-y-6">
        <PageHeader title="Purchase" subtitle="Loading…" />
        <Card><CardContent className="py-12 text-center text-gray-500">Loading…</CardContent></Card>
      </div>
    );
  }

  const categoryLabel = PURCHASE_CATEGORIES.find((c) => c.value === purchase.category)?.label ?? purchase.category;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Purchase #${purchase.id}`}
        subtitle={purchase.supplier_name}
      />
      <p className="text-sm">
        <Link href="/purchases" className="text-indigo-600 hover:text-indigo-700">← Back to Purchases</Link>
      </p>

      <Card>
        <CardHeader><CardTitle className="text-sm">Details</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          <div><span className="text-gray-600">Supplier:</span> <span className="font-medium">{purchase.supplier_name}</span></div>
          {purchase.supplier_vat_id && <div><span className="text-gray-600">VAT ID:</span> <span className="font-medium">{purchase.supplier_vat_id}</span></div>}
          <div><span className="text-gray-600">Invoice number:</span> <span className="font-medium">{purchase.invoice_number || "—"}</span></div>
          <div><span className="text-gray-600">Invoice date:</span> <span className="font-medium">{purchase.invoice_date ? new Date(purchase.invoice_date).toLocaleDateString() : "—"}</span></div>
          <div><span className="text-gray-600">Category:</span> <span className="font-medium">{categoryLabel}</span></div>
          {purchase.description && <div><span className="text-gray-600">Description:</span> <p className="font-medium mt-1">{purchase.description}</p></div>}
          <div className="pt-2 border-t border-gray-200 grid grid-cols-2 gap-4">
            <div><span className="text-gray-600">Amount ex VAT:</span> <span className="font-medium">{formatCents(purchase.amount_ex_vat_cents)}</span></div>
            <div><span className="text-gray-600">VAT ({purchase.vat_rate_percent}%):</span> <span className="font-medium">{formatCents(purchase.vat_cents)}</span></div>
            <div><span className="text-gray-600">Total incl VAT:</span> <span className="font-bold">{formatCents(purchase.amount_incl_vat_cents)}</span></div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Documents (receipts / incoming invoices)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {documents.length > 0 && (
            <ul className="space-y-1">
              {documents.map((doc) => (
                <li key={doc.id}>
                  {doc.file ? (
                    workersApi ? (
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await apiGetBlob(doc.file!);
                          if (!res.ok) return;
                          const blob = await res.blob();
                          const a = document.createElement("a");
                          a.href = URL.createObjectURL(blob);
                          a.download = doc.file_name || "document";
                          a.click();
                          URL.revokeObjectURL(a.href);
                        }}
                        className="text-sm text-indigo-600 hover:text-indigo-800 bg-transparent border-none cursor-pointer p-0 font-inherit text-left"
                      >
                        {doc.file_name || "Document"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                      </button>
                    ) : (
                      <a
                        href={mediaUrl(doc.file)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm text-indigo-600 hover:text-indigo-800"
                      >
                        {doc.file_name || "Document"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                      </a>
                    )
                  ) : (
                    <span className="text-sm text-gray-500">
                      {doc.file_name || "Document"} — {new Date(doc.uploaded_at).toLocaleDateString()}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {canManage && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Attach receipt</label>
              <input
                type="file"
                accept=".pdf,application/pdf,image/*"
                className="text-sm text-gray-600 file:mr-2 file:rounded file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-indigo-700"
                disabled={uploading}
                onChange={handleFileUpload}
              />
              {uploading && <span className="text-xs text-gray-500 ml-2">Uploading…</span>}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
