import { BarChart3, Banknote, LayoutDashboard, Megaphone, Package, Percent, Settings, ShoppingBag, Users, Warehouse } from "lucide-react";

/** Permission required to see this nav item (bo.view_* or bo.manage_*). Omit = visible to all staff. */
export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "bo.view_dashboard" },
  { href: "/orders", label: "Orders", icon: ShoppingBag, permission: "bo.view_orders" },
  { href: "/products", label: "Products", icon: Package, permission: "bo.view_products" },
  { href: "/inventory", label: "Inventory", icon: Warehouse, permission: "bo.view_inventory" },
  { href: "/customers", label: "Customers", icon: Users, permission: "bo.view_customers" },
  { href: "/marketing", label: "Marketing", icon: Megaphone, permission: "bo.view_discounts" },
  { href: "/discounts", label: "Discounts", icon: Percent, permission: "bo.view_discounts" },
  { href: "/finance", label: "Finance", icon: Banknote, permission: "bo.view_orders" },
  { href: "/analytics", label: "Analytics", icon: BarChart3, permission: "bo.view_dashboard" },
  { href: "/settings", label: "Settings", icon: Settings, permission: "bo.manage_settings" },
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
