"use client";

import { Info } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";
import { Button } from "@/bo/ui/Button";
import { apiBaseUrl } from "@/bo/lib/api";

const CHANNELS = ["Amazon", "eBay", "Etsy"] as const;

const channelCardStyle: React.CSSProperties = {
  border: "1px solid var(--border)",
  borderRadius: "var(--radius)",
  padding: 16,
};

export default function MarketplacesPage() {
  const syncUrl = `${apiBaseUrl()}/internal/cron/sync-marketplaces`;
  return (
    <div>
      <PageHeader
        title="Marketplaces"
        subtitle="Catalog and order sync to Amazon, eBay, Etsy · sample data"
      />

      <Card style={{ marginBottom: 16 }}>
        <CardHeader>
          <div>
            <CardTitle>Channel sync</CardTitle>
            <div className="card-sub">
              Configure credentials in Settings, then run sync jobs here or on a schedule
            </div>
          </div>
        </CardHeader>
        <div className="quicklinks">
          {CHANNELS.map((name) => (
            <div key={name} style={channelCardStyle}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: 10,
                }}
              >
                <span className="cell-strong">{name}</span>
                <span className="pill neutral">Not connected</span>
              </div>
              <Button variant="ghost" size="sm" disabled style={{ width: "100%", opacity: 0.6 }}>
                Sync catalog — coming soon
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Manual trigger</CardTitle>
        </CardHeader>
        <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
          Listings and orders can be synced to marketplace channels via API or channel apps. Run a sync job with:
        </p>
        <div
          style={{
            marginTop: 12,
            fontFamily: "var(--mono)",
            fontSize: 12.5,
            color: "var(--text-body)",
            background: "var(--panel)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-sm)",
            padding: "12px 14px",
          }}
        >
          GET {syncUrl}
        </div>
        <p style={{ fontSize: 12, color: "var(--muted-2)", marginTop: 10 }}>
          Requires <span style={{ fontFamily: "var(--mono)" }}>X-Cron-Secret</span> or{" "}
          <span style={{ fontFamily: "var(--mono)" }}>Authorization: Bearer</span>.
        </p>
      </Card>

      <div className="footnote">
        <Info strokeWidth={1.9} />
        Channel connections are not built yet — buttons are intentionally disabled · sample data
      </div>
    </div>
  );
}
