"use client";

import Link from "next/link";
import { Shield, ScrollText, Tags } from "lucide-react";
import PageHeader from "@/components/bo/PageHeader";
import { Card, CardContent } from "@/components/ui/Card";
import { useMe } from "@/components/bo/me-context";

const sections: Array<{
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  permission?: string;
}> = [
  {
    href: "/settings/staff",
    icon: Shield,
    title: "Staff Management",
    description: "Invite staff, assign roles, deactivate accounts.",
  },
  {
    href: "/settings/activity",
    icon: ScrollText,
    title: "Activity Log",
    description: "Audit trail of all staff actions in the backoffice.",
  },
  {
    href: "/settings/tags",
    icon: Tags,
    title: "Product Tags",
    description: "Manage shop filter tags (water type, species, environment).",
    permission: "bo.view_product_tags",
  },
];

export default function SettingsPage() {
  const me = useMe();
  const visibleSections = sections.filter(
    (s) => !s.permission || (me.permissions && me.permissions.includes(s.permission))
  );

  return (
    <div className="space-y-6">
      <PageHeader title="Settings" subtitle="Manage your backoffice configuration." />
      <div className="grid gap-4 sm:grid-cols-2">
        {visibleSections.map((s) => (
          <Link key={s.href} href={s.href}>
            <Card className="hover:border-indigo-300 transition cursor-pointer h-full">
              <CardContent className="flex items-start gap-4 p-5">
                <div className="rounded-lg bg-indigo-50 p-2.5 text-indigo-600">
                  <s.icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-gray-900">{s.title}</h3>
                  <p className="mt-1 text-xs text-gray-500">{s.description}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
