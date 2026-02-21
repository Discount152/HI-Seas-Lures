"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { djangoBaseUrl } from "@/lib/django";

type RegionItem = { id: string; name: string; currency_code: string; is_default?: boolean };

/** Phase 7: Localization / Store Settings — regions, currencies (stub: single store). */
export default function LocalizationSettingsPage() {
  const [regions, setRegions] = useState<RegionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRegions = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`${djangoBaseUrl()}/bo/api/regions/`, {
      method: "GET",
      credentials: "include",
      headers: { Accept: "application/json" },
    });
    if (res.ok) {
      const data = (await res.json()) as { results?: RegionItem[] };
      setRegions(data.results ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchRegions());
  }, [fetchRegions]);

  const defaultRegion = regions.find((r) => r.is_default) ?? regions[0];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Localization & Store"
        subtitle="Regions, currencies, and tax rules (single store by default)"
      />
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Current store</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading && <p className="text-sm text-gray-500">Loading…</p>}
          {!loading && defaultRegion && (
            <p className="text-sm text-gray-700">
              <strong>{defaultRegion.name}</strong> — {defaultRegion.currency_code}
              {regions.length > 1 && ` (${regions.length} regions)`}
            </p>
          )}
          {!loading && regions.length === 0 && (
            <p className="text-sm text-gray-500">No regions configured.</p>
          )}
          <p className="text-xs text-gray-500 mt-2">
            Multi-region, tax rules, and currency management will be available when the backend supports them. Existing Order/Product behavior is unchanged for the single store.
          </p>
        </CardContent>
      </Card>
      <p className="text-sm">
        <Link href="/settings" className="text-indigo-600 hover:text-indigo-700">← Back to Settings</Link>
      </p>
    </div>
  );
}
