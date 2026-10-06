"use client";



import { useCallback, useEffect, useState } from "react";

import Link from "next/link";

import { ChevronLeft } from "lucide-react";

import PageHeader from "@/bo/components/PageHeader";

import { Card, CardHeader, CardTitle } from "@/bo/ui/Card";

import { apiGet } from "@/bo/lib/api";



type RegionItem = { id: string; name: string; currency_code: string; is_default?: boolean };



/** Phase 7: Localization / Store Settings — regions, currencies (stub: single store). */

export default function LocalizationSettingsPage() {

  const [regions, setRegions] = useState<RegionItem[]>([]);

  const [loading, setLoading] = useState(true);



  const fetchRegions = useCallback(async () => {

    setLoading(true);

    const { status, data } = await apiGet<{ results?: RegionItem[] }>("/bo/api/regions/");

    if (status === 200 && data) {

      setRegions(data.results ?? []);

    }

    setLoading(false);

  }, []);



  useEffect(() => {

    queueMicrotask(() => fetchRegions());

  }, [fetchRegions]);



  const defaultRegion = regions.find((r) => r.is_default) ?? regions[0];



  return (

    <div>

      <PageHeader

        title="Localization & Store"

        subtitle="Regions, currencies, and tax rules (single store by default)"

      />

      <Card>

        <CardHeader>

          <CardTitle>Current store</CardTitle>

        </CardHeader>

        {loading ? (

          <p className="sec-note">Loading…</p>

        ) : defaultRegion ? (

          <p style={{ fontSize: 13, color: "var(--text-body)" }}>

            <strong style={{ color: "var(--text)" }}>{defaultRegion.name}</strong> — {defaultRegion.currency_code}

            {regions.length > 1 && ` (${regions.length} regions)`}

          </p>

        ) : (

          <p className="sec-note">No regions configured.</p>

        )}

        <p className="form-note" style={{ marginTop: 10 }}>

          Multi-region, tax rules, and currency management will be available when the backend supports them. Existing Order/Product behavior is unchanged for the single store.

        </p>

      </Card>

      <Link href="/bo/settings" className="backlink">

        <ChevronLeft strokeWidth={2} style={{ height: 15, width: 15 }} />

        Back to Settings

      </Link>

    </div>

  );

}

