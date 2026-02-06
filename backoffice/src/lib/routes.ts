import { LayoutDashboard, Package, Percent, Settings, ShoppingBag, Users, Warehouse } from "lucide-react";

export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/orders", label: "Orders", icon: ShoppingBag },
  { href: "/products", label: "Products", icon: Package },
  { href: "/inventory", label: "Inventory", icon: Warehouse },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/discounts", label: "Discounts", icon: Percent },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

export function titleForPath(pathname: string): string {
  return NAV.find((n) => n.href === pathname)?.label ?? "Backoffice";
}

export function crumbForPath(pathname: string): { label: string; href: string }[] {
  const hit = NAV.find((n) => n.href === pathname);

  // Unknown route: just point to dashboard
  if (!hit) return [{ label: "Backoffice", href: "/dashboard" }];

  // Avoid duplicate `/dashboard` crumbs
  if (hit.href === "/dashboard") return [{ label: "Backoffice", href: "/dashboard" }];

  return [
    { label: "Backoffice", href: "/dashboard" },
    { label: hit.label, href: hit.href },
  ];
}
