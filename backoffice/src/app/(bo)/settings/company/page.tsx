"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getCompanySettings, patchCompanySettings } from "@/lib/metrics";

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
    <div className="space-y-6">
      <PageHeader
        title="Company"
        subtitle="Company name, address, and VAT number (used on invoices and tax reports)"
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Company details</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <p className="text-sm text-gray-500">Loading…</p>}
          {!loading && (
            <form onSubmit={handleSubmit} className="space-y-4 max-w-xl">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Company name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  maxLength={200}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
                <textarea
                  value={companyAddress}
                  onChange={(e) => setCompanyAddress(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm min-h-[80px]"
                  rows={3}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">VAT number</label>
                <input
                  type="text"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                  maxLength={32}
                  placeholder="e.g. NL123456789B01"
                />
              </div>
              {nextInvoiceNumber !== null && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Next invoice number</label>
                  <p className="text-sm text-gray-600">{nextInvoiceNumber} (read-only; assigned when orders are paid)</p>
                </div>
              )}
              {message && (
                <p className={`text-sm ${message.type === "success" ? "text-green-600" : "text-red-600"}`}>
                  {message.text}
                </p>
              )}
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
      <p className="text-sm">
        <Link href="/settings" className="text-indigo-600 hover:text-indigo-700">
          ← Back to Settings
        </Link>
      </p>
    </div>
  );
}
