"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import BoSubnav from "@/bo/components/BoSubnav";
import PageHeader from "@/bo/components/PageHeader";
import { FinanceHeaderActionsContext } from "@/bo/finance-header-actions";
import { Info } from "lucide-react";

const TABS = [
  {
    href: "/bo/finance/overview",
    label: "Overview",
    match: (pathname: string) =>
      pathname === "/bo/finance/overview" || pathname === "/bo/finance",
  },
  { href: "/bo/finance/purchases", label: "Purchases" },
  { href: "/bo/finance/bank", label: "Bank" },
  { href: "/bo/finance/payroll", label: "Payroll" },
  { href: "/bo/finance/deductions-tax", label: "Deductions & Tax" },
] as const;

function footnoteForPath(pathname: string): string {
  if (pathname.startsWith("/bo/finance/purchases")) {
    return 'Click "Add purchase" to open the entry form · sample data';
  }
  if (pathname.startsWith("/bo/finance/bank")) {
    return "Credits show teal, debits red · linked order/purchase columns cross-reference · sample data";
  }
  if (pathname.startsWith("/bo/finance/payroll")) {
    return '"Add employee" and "Add payment" open entry forms · sample data';
  }
  if (pathname.startsWith("/bo/finance/deductions-tax")) {
    return 'This tab stacks two sections (VAT & Tax, Deductions) · "Log time / mileage" open entry forms · sample data';
  }
  return "Finance uses in-page tabs (Overview / Purchases / Bank / Payroll / Deductions & Tax) · Overview shown · sample data";
}

export default function FinanceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [headerActions, setHeaderActions] = useState<ReactNode>(null);

  return (
    <FinanceHeaderActionsContext.Provider value={{ setActions: setHeaderActions }}>
      <PageHeader
        title="Finance"
        subtitle="Revenue, tax, purchases, bank, and payroll · sample data"
        right={headerActions}
      />
      <BoSubnav tabs={[...TABS]} />
      {children}
      <div className="footnote">
        <Info strokeWidth={1.9} />
        {footnoteForPath(pathname)}
      </div>
    </FinanceHeaderActionsContext.Provider>
  );
}
