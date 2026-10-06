"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, Save } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { Button } from "@/bo/ui/Button";
import { getCompanySettings, patchCompanySettings } from "@/bo/lib/metrics";

export default function CompanySettingsPage() {
  const [companyName, setCompanyName] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [vatNumber, setVatNumber] = useState("");
  const [nextInvoiceNumber, setNextInvoiceNumber] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    const { status, data } = await getCompanySettings();
    if (status === 200 && data) {
      setCompanyName(data.company_name);
      setCompanyAddress(data.company_address);
      setVatNumber(data.vat_number);
      setNextInvoiceNumber(data.next_invoice_number);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchSettings());
  }, [fetchSettings]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    const { status } = await patchCompanySettings({
      company_name: companyName,
      company_address: companyAddress,
      vat_number: vatNumber,
    });
    setSaving(false);
    if (status === 200) {
      setMessage({ type: "success", text: "Company settings saved." });
    } else {
      setMessage({ type: "error", text: "Failed to save." });
    }
  };

  return (
    <div>
      <PageHeader
        title="Company"
        subtitle="Company name, address, and VAT number — used on invoices and tax reports"
      />

      <Card className="form-narrow">
        <CardHeader>
          <CardTitle>Company details</CardTitle>
        </CardHeader>
        {loading ? (
          <p className="sec-note">Loading…</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="dfield">
              <label>Company name</label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                maxLength={200}
              />
            </div>
            <div className="dfield">
              <label>Address</label>
              <textarea
                value={companyAddress}
                onChange={(e) => setCompanyAddress(e.target.value)}
                rows={3}
              />
            </div>
            <div className="dfield">
              <label>VAT / Tax number</label>
              <input
                type="text"
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value)}
                maxLength={32}
                placeholder="e.g. NL123456789B01"
              />
            </div>
            {nextInvoiceNumber !== null && (
              <div className="dfield">
                <label>Next invoice number</label>
                <input
                  type="text"
                  value={String(nextInvoiceNumber)}
                  disabled
                  style={{ background: "var(--panel)", color: "var(--muted)" }}
                />
                <span className="form-note">Read-only — assigned automatically when an order is paid.</span>
              </div>
            )}
            {message && (
              <p className={message.type === "success" ? "msg-ok" : "msg-err"} style={{ marginTop: 4 }}>
                {message.text}
              </p>
            )}
            <div style={{ marginTop: 16 }}>
              <Button type="submit" variant="primary" disabled={saving}>
                <Save strokeWidth={2} />
                {saving ? "Saving…" : "Save"}
              </Button>
            </div>
          </form>
        )}
      </Card>

      <Link href="/bo/settings" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Settings
      </Link>
    </div>
  );
}
