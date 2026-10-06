"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import PageHeader from "@/components/bo/PageHeader";
import { cn } from "@/lib/cn";

const TABS = [
  { href: "/finance/overview", label: "Overview" },
  { href: "/finance/purchases", label: "Purchases" },
  { href: "/finance/bank", label: "Bank" },
  { href: "/finance/payroll", label: "Payroll" },
  { href: "/finance/deductions-tax", label: "Deductions & Tax" },
] as const;

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Finance"
        subtitle="Revenue, tax, purchases, bank, and payroll"
      />
      <nav className="flex gap-1 border-b border-gray-200">
        {TABS.map(({ href, label }) => {
          const isActive =
            pathname === href ||
            pathname.startsWith(href + "/") ||
            (href === "/finance/overview" && pathname === "/finance");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "px-4 py-2 text-sm font-medium rounded-t-lg -mb-px flex items-center gap-2 transition",
                isActive
                  ? "bg-white border border-b-0 border-gray-200 text-gray-900"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
