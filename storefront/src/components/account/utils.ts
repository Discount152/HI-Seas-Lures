import { COUNTRIES } from "@/data/countries";
import type { ProfileData } from "@/lib/api";

export function displayName(profile: ProfileData | null, email?: string | null): string {
  const name = profile?.shipping_name?.trim();
  if (name) return name;
  return email?.split("@")[0] ?? "Account";
}

export function firstName(profile: ProfileData | null, email?: string | null): string {
  const name = displayName(profile, email);
  return name.split(/\s+/)[0] ?? name;
}

export function initials(profile: ProfileData | null, email?: string | null): string {
  const name = profile?.shipping_name?.trim();
  if (name) {
    return name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("");
  }
  const local = email?.split("@")[0] ?? "";
  return local.slice(0, 2).toUpperCase() || "?";
}

export function countryName(code: string): string {
  if (!code) return "";
  return COUNTRIES.find((c) => c.code === code)?.name ?? code;
}

export function formatShippingAddress(profile: ProfileData | null): string[] {
  if (!profile) return [];
  const lines: string[] = [];
  if (profile.shipping_street?.trim()) lines.push(profile.shipping_street.trim());
  const cityLine = [profile.shipping_city, profile.shipping_state, profile.shipping_postcode]
    .map((s) => s?.trim())
    .filter(Boolean)
    .join(", ");
  if (cityLine) lines.push(cityLine);
  const country = countryName(profile.shipping_country);
  if (country) lines.push(country);
  return lines;
}

export function hasShippingAddress(profile: ProfileData | null): boolean {
  return formatShippingAddress(profile).length > 0;
}

export type AccountNavKey =
  | "profile"
  | "orders"
  | "wishlist"
  | "subscriptions"
  | "returns"
  | "addresses"
  | "payment";

export function orderStatusLabel(status: string): string {
  switch (status) {
    case "paid":
      return "Processing";
    case "failed":
      return "Failed";
    case "pending":
      return "Pending";
    default:
      return status.charAt(0).toUpperCase() + status.slice(1);
  }
}

export function orderStatusClasses(status: string): string {
  switch (status) {
    case "paid":
      return "bg-amber-100 text-amber-800";
    case "failed":
      return "bg-red-100 text-red-700";
    default:
      return "bg-slate-100 text-slate-700";
  }
}
