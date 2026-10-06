"use client";

import { useState } from "react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { apiPost } from "@/lib/api";
import { usePermissions } from "@/hooks/usePermissions";
import { Trash2, Loader2, AlertTriangle } from "lucide-react";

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
      <div className="space-y-6">
        <PageHeader title="Data & maintenance" subtitle="Remove test orders and related data." />
        <Card>
          <CardContent className="py-8 text-center text-gray-600">
            Only superusers can access maintenance actions.
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Data & maintenance"
        subtitle="Remove test orders from the storefront and back office. Orders placed with Stripe test keys are marked as test; use “Include all orders” for one-time cleanup of orders created before that."
      />
      {result && (
        <div
          className={`rounded-md border px-4 py-3 text-sm ${
            result.type === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {result.text}
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm flex items-center gap-2">
            <Trash2 className="h-4 w-4" />
            Remove test orders
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Permanently deletes orders marked as test (placed with Stripe test key) and all related
            data: order items, returns, documents, and bank transaction links. Back office and
            storefront (e.g. My profile orders) will no longer show them.
          </p>
          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAllOrders}
              onChange={(e) => setIncludeAllOrders(e.target.checked)}
              className="mt-1 rounded border-gray-300"
            />
            <span className="text-sm text-gray-700">
              <strong>Include all orders</strong> — Also delete every order in the database (use for
              one-time cleanup of orders created before the test flag existed). This removes
              <em> all</em> orders, not only test ones.
            </span>
          </label>
          {!confirmOpen ? (
            <Button
              variant="destructive"
              onClick={() => setConfirmOpen(true)}
              disabled={running}
            >
              Remove test orders
            </Button>
          ) : (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-4 space-y-3">
              <p className="text-sm text-amber-800 flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {includeAllOrders
                  ? "This will delete every order and related data. This cannot be undone."
                  : "This will permanently delete all test orders and related data. This cannot be undone."}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  onClick={runDeleteTestOrders}
                  disabled={running}
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Running…
                    </>
                  ) : (
                    "Confirm and remove"
                  )}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setConfirmOpen(false)}
                  disabled={running}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
