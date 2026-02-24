"use client";

import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export default function MarketplacesPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Marketplaces" subtitle="Catalog and order sync to Amazon, eBay, Etsy" />
      <Card>
        <CardHeader>
          <CardTitle>Channel sync</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            Listings and orders can be synced to marketplace channels via API or channel apps. Configure credentials in
            Settings and run sync jobs from here or a scheduler.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" disabled>
              Sync catalog to Amazon (coming soon)
            </Button>
            <Button variant="outline" disabled>
              Sync catalog to eBay (coming soon)
            </Button>
            <Button variant="outline" disabled>
              Sync catalog to Etsy (coming soon)
            </Button>
          </div>
          <p className="text-xs text-gray-500">
            Sync jobs: run <code className="bg-gray-100 px-1 rounded">python manage.py sync_marketplaces</code> to
            trigger catalog/order sync when configured.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
