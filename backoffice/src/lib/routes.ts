import {
  BarChart3,
  Banknote,
  FileStack,
  FileText,
  LayoutDashboard,
  Megaphone,
  Package,
  Percent,
  Settings,
  ShoppingBag,
  Store,
  Users,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

export type NavItemDef = {
  href: string;
  label: string;
  icon: LucideIcon;
  permission?: string;
  badge?: number;
};

export type NavGroupDef = {
  label: string;
  items: NavItemDef[];
};

/** Grouped sidebar navigation matching Open Design mocks. */
export const NAV_GROUPS: NavGroupDef[] = [
  {
    label: "Overview",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "bo.view_dashboard" },
      { href: "/orders", label: "Orders", icon: ShoppingBag, permission: "bo.view_orders" },
      { href: "/products", label: "Products", icon: Package, permission: "bo.view_products" },
      { href: "/inventory", label: "Inventory", icon: Warehouse, permission: "bo.view_inventory" },
      { href: "/customers", label: "Customers", icon: Users, permission: "bo.view_customers" },
    ],
  },
  {
    label: "Growth",
    items: [
      { href: "/marketing", label: "Marketing", icon: Megaphone, permission: "bo.view_discounts" },
      { href: "/discounts", label: "Discounts", icon: Percent, permission: "bo.view_discounts" },
      { href: "/marketplaces", label: "Marketplaces", icon: Store, permission: "bo.view_products" },
      { href: "/analytics", label: "Analytics", icon: BarChart3, permission: "bo.view_dashboard" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/finance", label: "Finance", icon: Banknote, permission: "bo.view_orders" },
      { href: "/documents", label: "Documents", icon: FileStack, permission: "bo.view_orders" },
      { href: "/content", label: "Content", icon: FileText, permission: "bo.manage_settings" },
      { href: "/settings", label: "Settings", icon: Settings, permission: "bo.manage_settings" },
    ],
  },
];

export const NAV = NAV_GROUPS.flatMap((g) => g.items);

export function isNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === "/finance" && pathname.startsWith("/finance")) return true;
  if (href === "/content" && pathname.startsWith("/content")) return true;
  if (href === "/settings" && pathname.startsWith("/settings")) return true;
  if (href === "/inventory" && pathname.startsWith("/inventory")) return true;
  return pathname.startsWith(`${href}/`);
}

export function titleForPath(pathname: string): string {
  const hit = NAV.find((n) => isNavActive(pathname, n.href));
  return hit?.label ?? "Back Office";
}

export function crumbForPath(pathname: string): { label: string; href: string }[] {
  const hit = NAV.find((n) => isNavActive(pathname, n.href));
  if (!hit) return [{ label: "Back Office", href: "/dashboard" }];
  if (hit.href === "/dashboard") return [{ label: "Back Office", href: "/dashboard" }];
  return [
    { label: "Back Office", href: "/dashboard" },
    { label: hit.label, href: hit.href },
  ];
}
