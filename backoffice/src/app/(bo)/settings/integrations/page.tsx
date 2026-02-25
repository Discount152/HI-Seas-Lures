"use client";

import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { apiBaseUrl } from "@/lib/api";

export default function IntegrationsPage() {
  const syncUrl = `${apiBaseUrl()}/internal/cron/sync-pim-erp`;
  return (
    <div className="space-y-6">
      <PageHeader title="Integrations (PIM/ERP)" subtitle="Sync products, inventory, and orders to external systems." />
      <Card>
        <CardHeader>
          <CardTitle>PIM / ERP sync</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Configure PIM_ERP_ENABLED and PIM_ERP_PROVIDER (e.g. netsuite, quickbooks) in your environment, then run sync
            jobs from a scheduler or manually.
          </p>
          <p className="text-xs text-gray-500">
            Manual trigger: <code className="bg-gray-100 px-1 rounded">GET {syncUrl}</code> (requires{" "}
            <code className="bg-gray-100 px-1 rounded">X-Cron-Secret</code> or <code className="bg-gray-100 px-1 rounded">Authorization: Bearer</code>).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
