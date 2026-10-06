"use client";

import Link from "next/link";
import { Users, History, Tag, Globe, Shield, Building2, Plug, Database } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { usePermissions } from "@/hooks/usePermissions";

const SETTINGS_SECTIONS = [
  { href: "/settings/staff", title: "Staff Management", description: "Invite staff, assign roles, deactivate accounts. Superuser only.", icon: Users, superuserOnly: true },
  { href: "/settings/activity", title: "Activity Log", description: "Audit log of staff actions.", icon: History, superuserOnly: false },
  { href: "/settings/company", title: "Company", description: "Company name, address, VAT number (invoices and tax reports).", icon: Building2, superuserOnly: false, permission: "bo.manage_settings" },
  { href: "/settings/tags", title: "Product Tags", description: "Shop filter tags for products.", icon: Tag, superuserOnly: false, permission: "bo.view_product_tags" },
  { href: "/settings/localization", title: "Localization & Store", description: "Regions, currencies, tax rules. Single store by default.", icon: Globe, superuserOnly: false },
  { href: "/settings/roles", title: "Roles", description: "View your role and how permissions map to roles.", icon: Shield, superuserOnly: false },
  { href: "/settings/integrations", title: "Integrations (PIM/ERP)", description: "NetSuite, QuickBooks, PIM sync. Configure and run sync jobs.", icon: Plug, superuserOnly: false, permission: "bo.manage_settings" },
  { href: "/settings/maintenance", title: "Data & maintenance", description: "Remove test orders and related data from storefront and back office.", icon: Database, superuserOnly: true },
] as const;

export default function SettingsPage() {
  const { can, isSuperuser } = usePermissions();

  const visibleSections = SETTINGS_SECTIONS.filter((section) =>
    section.superuserOnly ? isSuperuser : "permission" in section ? can(section.permission) : true,
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your backoffice configuration." />
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleSections.map(({ href, title, description, icon: Icon }) => (
          <Link key={href} href={href}>
            <Card className="hover:border-indigo-300 transition cursor-pointer h-full">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
                  <p className="mt-1 text-xs text-gray-500">{description}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
