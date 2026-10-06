"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Trash2, Loader2, AlertTriangle } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { Button } from "@/bo/ui/Button";
import { apiPost } from "@/bo/lib/api";
import { usePermissions } from "@/bo/hooks/usePermissions";

type DeleteResponse = { deleted?: number; message?: string; error?: string };

export default function MaintenancePage() {
  const { isSuperuser } = usePermissions();
  const [includeAllOrders, setIncludeAllOrders] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function runDeleteTestOrders() {
    setRunning(true);
    setResult(null);
    const { status, data } = await apiPost<DeleteResponse>(
      "/bo/api/maintenance/delete-test-orders",
      { include_all_orders: includeAllOrders }
    );
    setRunning(false);
    setConfirmOpen(false);
    if (status === 200 && data?.deleted !== undefined) {
      setResult({
        type: "success",
        text: data.message ?? `Removed ${data.deleted} order(s) and all related data.`,
      });
    } else {
      const err = (data as DeleteResponse)?.error ?? (data as { detail?: string })?.detail ?? "Request failed.";
      setResult({ type: "error", text: String(err) });
    }
  }

  if (!isSuperuser) {
    return (
      <div>
        <PageHeader title="Data & maintenance" subtitle="Remove test orders and related data." />
        <Card>
          <p className="sec-note" style={{ padding: "24px 0", textAlign: "center" }}>
            Only superusers can access maintenance actions.
          </p>
        </Card>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Data & maintenance"
        subtitle='Remove test orders from the storefront and back office. Orders placed with Stripe test keys are marked as test; use "Include all orders" for one-time cleanup of orders created before that.'
      />
      {result && (
        <p className={result.type === "success" ? "msg-ok" : "msg-err"} style={{ marginBottom: 16 }}>
          {result.text}
        </p>
      )}
      <Card className="form-narrow">
        <CardHeader>
          <CardTitle>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <Trash2 strokeWidth={1.9} />
              Remove test orders
            </span>
          </CardTitle>
        </CardHeader>
        <p style={{ fontSize: 13, color: "var(--text-body)", lineHeight: 1.55 }}>
          Permanently deletes orders marked as test (placed with Stripe test key) and all related
          data: order items, returns, documents, and bank transaction links. Back office and
          storefront (e.g. My profile orders) will no longer show them.
        </p>
        <label className="check" style={{ marginTop: 16, alignItems: "flex-start" }}>
          <input
            type="checkbox"
            checked={includeAllOrders}
            onChange={(e) => setIncludeAllOrders(e.target.checked)}
            style={{ marginTop: 2 }}
          />
          <span>
            <strong>Include all orders</strong> — Also delete every order in the database (use for
            one-time cleanup of orders created before the test flag existed). This removes
            <em> all</em> orders, not only test ones.
          </span>
        </label>
        {!confirmOpen ? (
          <div style={{ marginTop: 16 }}>
            <Button
              variant="ghost"
              onClick={() => setConfirmOpen(true)}
              disabled={running}
              style={{ color: "var(--danger)" }}
            >
              Remove test orders
            </Button>
          </div>
        ) : (
          <div
            style={{
              marginTop: 16,
              padding: 16,
              borderRadius: "var(--radius-sm)",
              border: "1px solid #fde68a",
              background: "var(--warn-weak)",
            }}
          >
            <p
              style={{
                fontSize: 13,
                color: "#b45309",
                display: "flex",
                alignItems: "flex-start",
                gap: 8,
                lineHeight: 1.5,
              }}
            >
              <AlertTriangle strokeWidth={1.9} style={{ flexShrink: 0, marginTop: 2 }} />
              {includeAllOrders
                ? "This will delete every order and related data. This cannot be undone."
                : "This will permanently delete all test orders and related data. This cannot be undone."}
            </p>
            <div style={{ display: "flex", gap: 8, marginTop: 12 }}>
              <Button
                variant="ghost"
                onClick={runDeleteTestOrders}
                disabled={running}
                style={{ color: "var(--danger)" }}
              >
                {running ? (
                  <>
                    <Loader2 className="animate-spin" />
                    Running…
                  </>
                ) : (
                  "Confirm and remove"
                )}
              </Button>
              <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={running}>
                Cancel
              </Button>
            </div>
          </div>
        )}
      </Card>
      <Link href="/bo/settings" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Settings
      </Link>
    </div>
  );
}
