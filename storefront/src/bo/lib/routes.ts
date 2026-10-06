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
      { href: "/bo/dashboard", label: "Dashboard", icon: LayoutDashboard, permission: "bo.view_dashboard" },
      { href: "/bo/orders", label: "Orders", icon: ShoppingBag, permission: "bo.view_orders" },
      { href: "/bo/products", label: "Products", icon: Package, permission: "bo.view_products" },
      { href: "/bo/inventory", label: "Inventory", icon: Warehouse, permission: "bo.view_inventory" },
      { href: "/bo/customers", label: "Customers", icon: Users, permission: "bo.view_customers" },
    ],
  },
  {
    label: "Growth",
    items: [
      { href: "/bo/marketing", label: "Marketing", icon: Megaphone, permission: "bo.view_discounts" },
      { href: "/bo/discounts", label: "Discounts", icon: Percent, permission: "bo.view_discounts" },
      { href: "/bo/marketplaces", label: "Marketplaces", icon: Store, permission: "bo.view_products" },
      { href: "/bo/analytics", label: "Analytics", icon: BarChart3, permission: "bo.view_dashboard" },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/bo/finance", label: "Finance", icon: Banknote, permission: "bo.view_orders" },
      { href: "/bo/documents", label: "Documents", icon: FileStack, permission: "bo.view_orders" },
      { href: "/bo/content", label: "Content", icon: FileText, permission: "bo.manage_settings" },
      { href: "/bo/settings", label: "Settings", icon: Settings, permission: "bo.manage_settings" },
    ],
  },
];

/** Flat list for title/crumbs helpers. */
export const NAV = NAV_GROUPS.flatMap((g) => g.items);

export function isNavActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (href === "/bo/finance" && pathname.startsWith("/bo/finance")) return true;
  if (href === "/bo/content" && pathname.startsWith("/bo/content")) return true;
  if (href === "/bo/settings" && pathname.startsWith("/bo/settings")) return true;
  if (href === "/bo/inventory" && pathname.startsWith("/bo/inventory")) return true;
  return pathname.startsWith(`${href}/`);
}

export function titleForPath(pathname: string): string {
  if (pathname === "/bo/profile" || pathname.startsWith("/bo/profile/")) return "My profile";
  const hit = NAV.find((n) => isNavActive(pathname, n.href));
  return hit?.label ?? "Back Office";
}

export function crumbForPath(pathname: string): { label: string; href: string }[] {
  if (pathname === "/bo/profile" || pathname.startsWith("/bo/profile/")) {
    return [
      { label: "Back Office", href: "/bo/dashboard" },
      { label: "My profile", href: "/bo/profile" },
    ];
  }

  const hit = NAV.find((n) => isNavActive(pathname, n.href));
  if (!hit) return [{ label: "Back Office", href: "/bo/dashboard" }];
  if (hit.href === "/bo/dashboard") return [{ label: "Back Office", href: "/bo/dashboard" }];

  return [
    { label: "Back Office", href: "/bo/dashboard" },
    { label: hit.label, href: hit.href },
  ];
}
