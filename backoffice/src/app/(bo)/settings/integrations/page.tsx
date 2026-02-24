"use client";

import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

export default function IntegrationsPage() {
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
            <code className="bg-gray-100 px-1 rounded">python manage.py sync_pim_erp --products --inventory --orders</code>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
