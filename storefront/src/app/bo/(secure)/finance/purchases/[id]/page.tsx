"use client";



import { useCallback, useEffect, useState } from "react";

import Link from "next/link";

import { useParams } from "next/navigation";

import { Upload } from "lucide-react";

import { Card } from "@/bo/ui/Card";

import {

  getPurchaseDetail,

  getPurchaseDocuments,

  uploadPurchaseDocument,

  PURCHASE_CATEGORIES,

  type PurchaseListItem,

  type OrderDocumentItem,

} from "@/bo/lib/metrics";

import { useCurrency } from "@/bo/contexts/CurrencyContext";

import { mediaUrl } from "@/bo/lib/urls";

import { useWorkersApi, apiGetBlob } from "@/bo/lib/api";

import { usePermissions } from "@/bo/hooks/usePermissions";



export default function FinancePurchaseDetailPage() {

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

  const fileInputId = "purchase-doc-upload";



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

      <div>

        <Link href="/bo/finance/purchases" className="backlink">

          ← Back to Purchases

        </Link>

        <Card style={{ marginTop: 18 }}>

          <div style={{ padding: "48px 0", textAlign: "center", color: "var(--muted)", fontSize: 13 }}>

            Loading…

          </div>

        </Card>

      </div>

    );

  }



  const categoryLabel = PURCHASE_CATEGORIES.find((c) => c.value === purchase.category)?.label ?? purchase.category;



  return (

    <div>

      <Link href="/bo/finance/purchases" className="backlink">

        ← Back to Purchases

      </Link>



      <div className="dsection" style={{ marginTop: 18 }}>

        <h3>Purchase #{purchase.id}</h3>

        <div className="drow">

          <span className="k">Supplier</span>

          <span className="v">{purchase.supplier_name}</span>

        </div>

        {purchase.supplier_vat_id && (

          <div className="drow">

            <span className="k">VAT ID</span>

            <span className="v">{purchase.supplier_vat_id}</span>

          </div>

        )}

        <div className="drow">

          <span className="k">Invoice number</span>

          <span className="v">{purchase.invoice_number || "—"}</span>

        </div>

        <div className="drow">

          <span className="k">Invoice date</span>

          <span className="v">

            {purchase.invoice_date ? new Date(purchase.invoice_date).toLocaleDateString() : "—"}

          </span>

        </div>

        <div className="drow">

          <span className="k">Category</span>

          <span className="v">{categoryLabel}</span>

        </div>

        {purchase.description && (

          <div className="drow" style={{ alignItems: "flex-start" }}>

            <span className="k">Description</span>

            <span className="v" style={{ textAlign: "right", maxWidth: "60%" }}>{purchase.description}</span>

          </div>

        )}

        <div className="drow">

          <span className="k">Amount ex VAT</span>

          <span className="v">{formatCents(purchase.amount_ex_vat_cents)}</span>

        </div>

        <div className="drow">

          <span className="k">VAT ({purchase.vat_rate_percent}%)</span>

          <span className="v">{formatCents(purchase.vat_cents)}</span>

        </div>

        <div className="drow total">

          <span className="k">Total incl VAT</span>

          <span className="v">{formatCents(purchase.amount_incl_vat_cents)}</span>

        </div>

      </div>



      <div className="dsection" style={{ marginTop: 16 }}>

        <h3>Documents</h3>

        <p className="card-sub" style={{ marginBottom: 12 }}>Receipts / incoming invoices</p>

        {documents.length > 0 ? (

          documents.map((doc) => (

            <div key={doc.id} className="ditem">

              <div>

                <div className="nm">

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

                        className="link-mono"

                        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, font: "inherit" }}

                      >

                        {doc.file_name || "Document"}

                      </button>

                    ) : (

                      <a

                        href={mediaUrl(doc.file)}

                        target="_blank"

                        rel="noopener noreferrer"

                        className="link-mono"

                      >

                        {doc.file_name || "Document"}

                      </a>

                    )

                  ) : (

                    doc.file_name || "Document"

                  )}

                </div>

                <div className="meta">{new Date(doc.uploaded_at).toLocaleDateString()}</div>

              </div>

            </div>

          ))

        ) : (

          <p className="sec-note">No documents attached.</p>

        )}

        {canManage && (

          <div style={{ marginTop: 12 }}>

            <label htmlFor={fileInputId} className="btn btn-ghost btn-sm" style={{ cursor: uploading ? "wait" : "pointer" }}>

              <Upload strokeWidth={1.9} />

              {uploading ? "Uploading…" : "Attach receipt"}

            </label>

            <input

              id={fileInputId}

              type="file"

              accept=".pdf,application/pdf,image/*"

              className="sr-only"

              disabled={uploading}

              onChange={handleFileUpload}

            />

          </div>

        )}

      </div>

    </div>

  );

}


