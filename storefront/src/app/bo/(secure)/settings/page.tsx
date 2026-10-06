"use client";

import Link from "next/link";
import { Users, History, Tag, Globe, Shield, Building2, Plug, Database } from "lucide-react";
import PageHeader from "@/bo/components/PageHeader";
import { usePermissions } from "@/bo/hooks/usePermissions";

const SETTINGS_SECTIONS = [
  { href: "/bo/settings/staff", title: "Staff Management", description: "Invite staff, assign roles, deactivate accounts.", icon: Users, superuserOnly: true },
  { href: "/bo/settings/activity", title: "Activity Log", description: "Audit log of staff actions.", icon: History, superuserOnly: false },
  { href: "/bo/settings/company", title: "Company", description: "Company name, address, VAT number (invoices and tax reports).", icon: Building2, superuserOnly: false, permission: "bo.manage_settings" },
  { href: "/bo/settings/tags", title: "Product Tags", description: "Shop filter tags for products.", icon: Tag, superuserOnly: false, permission: "bo.view_product_tags" },
  { href: "/bo/settings/localization", title: "Localization & Store", description: "Regions, currencies, tax rules. Single store by default.", icon: Globe, superuserOnly: false },
  { href: "/bo/settings/roles", title: "Roles", description: "View your role and how permissions map to roles.", icon: Shield, superuserOnly: false },
  { href: "/bo/settings/integrations", title: "Integrations (PIM/ERP)", description: "NetSuite, QuickBooks, PIM sync. Configure and run sync jobs.", icon: Plug, superuserOnly: false, permission: "bo.manage_settings" },
  { href: "/bo/settings/maintenance", title: "Data & maintenance", description: "Remove test orders and related data.", icon: Database, superuserOnly: true },
] as const;

export default function SettingsPage() {
  const { can, isSuperuser } = usePermissions();

  const visibleSections = SETTINGS_SECTIONS.filter((section) =>
    section.superuserOnly ? isSuperuser : "permission" in section ? can(section.permission) : true
  );

  return (
    <>
      <PageHeader title="Settings" subtitle="Manage your back office configuration" />
      <div className="hub">
        {visibleSections.map(({ href, title, description, icon: Icon, superuserOnly }) => (
          <Link key={href} href={href} className="hub-card">
            <div className="hub-ic">
              <Icon strokeWidth={1.9} />
            </div>
            <div>
              <h3>
                {title}
                {superuserOnly ? <span className="badge-su">Superuser</span> : null}
              </h3>
              <p>{description}</p>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
