"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { apiBaseUrl } from "@/bo/lib/api";

export default function IntegrationsPage() {
  const syncUrl = `${apiBaseUrl()}/internal/cron/sync-pim-erp`;
  return (
    <div>
      <PageHeader title="Integrations (PIM/ERP)" subtitle="Sync products, inventory, and orders to external systems." />
      <Card>
        <CardHeader>
          <CardTitle>PIM / ERP sync</CardTitle>
        </CardHeader>
        <p style={{ fontSize: 13, color: "var(--text-body)", lineHeight: 1.55 }}>
          Configure PIM_ERP_ENABLED and PIM_ERP_PROVIDER (e.g. netsuite, quickbooks) in your environment, then run sync
          jobs from a scheduler or manually.
        </p>
        <p className="form-note" style={{ marginTop: 12 }}>
          Manual trigger: <span className="cc">GET {syncUrl}</span> (requires{" "}
          <span className="cc">X-Cron-Secret</span> or <span className="cc">Authorization: Bearer</span>).
        </p>
      </Card>
      <Link href="/bo/settings" className="backlink">
        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />
        Back to Settings
      </Link>
    </div>
  );
}
