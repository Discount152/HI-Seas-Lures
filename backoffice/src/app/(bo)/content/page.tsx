"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { getStorefrontCopy, patchStorefrontCopy } from "@/lib/content";
import { storefrontBaseUrl } from "@/lib/django";

type FieldDef = { key: string; label: string; multiline?: boolean };
type SectionDef = { id: string; title: string; viewPath?: string; fields: FieldDef[] };

const AREAS = [
  { id: "home", label: "Home" },
  { id: "footer", label: "Footer & Nav" },
  { id: "shop", label: "Shop" },
  { id: "cart", label: "Cart & Checkout" },
  { id: "builder", label: "Builder" },
  { id: "account", label: "Account" },
  { id: "global", label: "Global" },
] as const;

const AREA_SECTIONS: Record<string, SectionDef[]> = {
  home: [
    { id: "hero", title: "Hero", viewPath: "/", fields: [
      { key: "home.hero.headline", label: "Main headline" },
      { key: "home.hero.subhead", label: "Subhead" },
      { key: "home.hero.primary_cta", label: "Primary button text" },
      { key: "home.hero.secondary_cta_builder", label: "Secondary button (Builder)" },
      { key: "home.hero.secondary_cta_limited", label: "Secondary button (Limited Drops)" },
    ]},
    { id: "top_sellers", title: "Top Sellers", viewPath: "/", fields: [
      { key: "home.top_sellers.eyebrow", label: "Eyebrow" },
      { key: "home.top_sellers.heading", label: "Heading" },
      { key: "home.top_sellers.body", label: "Body" },
      { key: "home.top_sellers.cta", label: "CTA button text" },
    ]},
    { id: "value_section", title: "Value section", viewPath: "/", fields: [
      { key: "home.value_section.eyebrow", label: "Eyebrow" },
      { key: "home.value_section.heading", label: "Heading" },
      { key: "home.value_section.body", label: "Body" },
      { key: "home.value_section.bullets", label: "Bullets (one per line)", multiline: true },
      { key: "home.value_section.cta", label: "CTA button text" },
    ]},
    { id: "newsletter", title: "Newsletter", viewPath: "/", fields: [
      { key: "home.newsletter.eyebrow", label: "Eyebrow" },
      { key: "home.newsletter.heading", label: "Heading" },
      { key: "home.newsletter.body", label: "Body" },
      { key: "home.newsletter.placeholder", label: "Email input placeholder" },
      { key: "home.newsletter.button", label: "Button text" },
      { key: "home.newsletter.disclaimer", label: "Disclaimer" },
    ]},
  ],
  footer: [
    { id: "footer_main", title: "Footer", viewPath: "/", fields: [
      { key: "footer.tagline", label: "Tagline" },
      { key: "footer.shop_title", label: "Shop section title" },
      { key: "footer.shop_all_lures", label: "Shop — All Lures" },
      { key: "footer.shop_categories", label: "Shop — Categories" },
      { key: "footer.shop_limited", label: "Shop — Limited Drops" },
      { key: "footer.shop_bundles", label: "Shop — Bundles" },
      { key: "footer.company_title", label: "Company section title" },
      { key: "footer.company_about", label: "Company — About" },
      { key: "footer.company_stories", label: "Company — Stories" },
      { key: "footer.company_contact", label: "Company — Contact" },
      { key: "footer.support_title", label: "Support section title" },
      { key: "footer.support_shipping", label: "Support — Shipping" },
      { key: "footer.support_returns", label: "Support — Returns" },
      { key: "footer.support_faq", label: "Support — FAQ" },
      { key: "footer.copyright", label: "Copyright (use {year} for year)" },
      { key: "footer.privacy", label: "Privacy link" },
      { key: "footer.terms", label: "Terms link" },
      { key: "footer.support", label: "Support link" },
    ]},
  ],
  shop: [
    { id: "shop_general", title: "Shop", viewPath: "/shop", fields: [] },
  ],
  cart: [
    { id: "cart_checkout", title: "Cart & Checkout", viewPath: "/cart", fields: [] },
  ],
  builder: [
    { id: "builder_general", title: "Builder", viewPath: "/builder", fields: [] },
  ],
  account: [
    { id: "account_general", title: "Account", viewPath: "/account/profile", fields: [] },
  ],
  global: [
    { id: "global_meta", title: "Global", fields: [] },
  ],
};

function matchesSearch(section: SectionDef, copy: Record<string, string>, q: string): boolean {
  if (!q.trim()) return true;
  const lower = q.toLowerCase();
  if (section.title.toLowerCase().includes(lower)) return true;
  for (const f of section.fields) {
    if (f.label.toLowerCase().includes(lower)) return true;
    const val = copy[f.key] ?? "";
    if (val.toLowerCase().includes(lower)) return true;
  }
  return false;
}

export default function ContentPage() {
  const [area, setArea] = useState("home");
  const [copy, setCopy] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [search, setSearch] = useState("");

  const sections = AREA_SECTIONS[area] ?? [];
  const filteredSections = useMemo(() => {
    return sections.filter((sec) => matchesSearch(sec, copy, search));
  }, [sections, copy, search]);

  const fetchCopy = useCallback(async (areaId: string) => {
    setLoading(true);
    const { status, data } = await getStorefrontCopy({ area: areaId });
    if (status === 200 && data) setCopy(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => fetchCopy(area));
  }, [area, fetchCopy]);

  const setValue = (key: string, value: string) => {
    setCopy((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);
    const updates: Record<string, string> = {};
    sections.forEach((sec) => {
      sec.fields.forEach((f) => {
        if (copy[f.key] !== undefined) updates[f.key] = copy[f.key];
      });
    });
    const { status } = await patchStorefrontCopy({ updates });
    setSaving(false);
    if (status === 200) {
      setMessage({ type: "success", text: "Copy saved." });
    } else {
      setMessage({ type: "error", text: "Failed to save." });
    }
  };

  const storefrontUrl = storefrontBaseUrl();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Storefront copy"
        subtitle="Edit headings, labels, and CTAs shown on the storefront. Changes take effect without code deploys."
        right={
          <a
            href={storefrontUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-700"
          >
            View storefront <ExternalLink className="h-4 w-4" />
          </a>
        }
      />
      <div className="flex flex-col sm:flex-row gap-4">
        <input
          type="search"
          placeholder="Search by label or value…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 max-w-xs border border-gray-300 rounded-md px-3 py-2 text-sm"
        />
      </div>
      {message && (
        <p className={`text-sm ${message.type === "success" ? "text-green-600" : "text-red-600"}`}>
          {message.text}
        </p>
      )}
      <div className="flex flex-wrap gap-2 border-b border-gray-200 pb-4">
        {AREAS.map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setArea(a.id)}
            className={`px-3 py-1.5 rounded-md text-sm font-medium ${
              area === a.id
                ? "bg-indigo-100 text-indigo-800"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            {a.label}
          </button>
        ))}
      </div>
      {loading && <p className="text-sm text-gray-500">Loading…</p>}
      {!loading && (
        <>
          {filteredSections.length === 0 ? (
            <p className="text-sm text-gray-500">No sections match your search, or this area has no fields yet.</p>
          ) : (
            filteredSections.map((section) => (
              <Card key={section.id}>
                <CardHeader className="flex flex-row items-center justify-between gap-4">
                  <CardTitle className="text-sm">{section.title}</CardTitle>
                  {section.viewPath != null && (
                    <a
                      href={`${storefrontUrl}${section.viewPath}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700"
                    >
                      View on site <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </CardHeader>
                <CardContent className="space-y-4">
                  {section.fields.length === 0 ? (
                    <p className="text-sm text-gray-500">No editable fields in this section yet.</p>
                  ) : (
                    section.fields.map((field) => (
                      <div key={field.key}>
                        <label className="block text-sm font-medium text-gray-700 mb-1">{field.label}</label>
                        {field.multiline ? (
                          <textarea
                            value={copy[field.key] ?? ""}
                            onChange={(e) => setValue(field.key, e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm min-h-[80px]"
                            rows={4}
                          />
                        ) : (
                          <input
                            type="text"
                            value={copy[field.key] ?? ""}
                            onChange={(e) => setValue(field.key, e.target.value)}
                            className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
                          />
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            ))
          )}
          <Button onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </>
      )}
    </div>
  );
}
