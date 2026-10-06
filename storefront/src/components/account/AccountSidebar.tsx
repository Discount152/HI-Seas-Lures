"use client";

import Link from "next/link";
import { cn } from "@/lib/cn";
import { useWishlistContext } from "@/contexts/WishlistContext";
import {
  displayName,
  initials,
  type AccountNavKey,
} from "@/components/account/utils";
import type { ProfileData } from "@/lib/api";

const NAV: { key: AccountNavKey; label: string; href: string; countKey?: "orders" | "wishlist" | "subscriptions" }[] = [
  { key: "profile", label: "Profile", href: "/account/profile" },
  { key: "orders", label: "Orders", href: "/account/profile#recent-orders", countKey: "orders" },
  { key: "wishlist", label: "Wishlist", href: "/account/wishlist", countKey: "wishlist" },
  { key: "subscriptions", label: "Subscriptions", href: "/account/subscriptions", countKey: "subscriptions" },
  { key: "returns", label: "Returns", href: "/account/returns" },
  { key: "addresses", label: "Addresses", href: "/account/profile#addresses" },
  { key: "payment", label: "Payment methods", href: "/account/profile#payment" },
];

type Props = {
  active: AccountNavKey;
  profile: ProfileData | null;
  email?: string | null;
  counts?: Partial<Record<"orders" | "wishlist" | "subscriptions", number>>;
};

export default function AccountSidebar({ active, profile, email, counts }: Props) {
  const wishlist = useWishlistContext();
  const wishlistCount = counts?.wishlist ?? wishlist?.products?.length;

  function isActive(item: (typeof NAV)[number]) {
    return item.key === active;
  }

  return (
    <aside className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-5 shadow-[var(--shadow-soft)] lg:sticky lg:top-6">
      <div className="flex flex-col items-center gap-3 border-b border-slate-200/70 pb-5 text-center">
        <div className="grid h-[76px] w-[76px] place-items-center rounded-full bg-slate-900 text-[26px] font-semibold text-white shadow-[0_0_0_4px_#fff,0_0_0_6px_var(--brand-teal)]">
          {initials(profile, email)}
        </div>
        <div>
          <div className="text-[17px] font-semibold text-slate-900">{displayName(profile, email)}</div>
          <div className="mt-0.5 text-[13px] text-slate-500">{email}</div>
        </div>
        {profile?.is_member ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-400/15 px-3 py-1 text-[11.5px] font-semibold text-teal-800">
            Member
          </span>
        ) : null}
      </div>

      <nav className="mt-4 flex flex-col gap-0.5">
        {NAV.map((item) => {
          const on = isActive(item);
          const count =
            item.countKey === "orders"
              ? counts?.orders
              : item.countKey === "wishlist"
                ? wishlistCount
                : item.countKey === "subscriptions"
                  ? counts?.subscriptions
                  : undefined;

          return (
            <Link
              key={item.key}
              href={item.href}
              className={cn(
                "flex items-center justify-between rounded-full px-3.5 py-2.5 text-[14.5px] font-medium transition-colors",
                on ? "bg-slate-900/6 font-semibold text-slate-900" : "text-slate-500 hover:bg-slate-900/4 hover:text-slate-900"
              )}
            >
              {item.label}
              {count != null && count > 0 ? (
                <span className="text-xs font-semibold text-slate-400">{count}</span>
              ) : null}
            </Link>
          );
        })}

        <div className="my-3 h-px bg-slate-200/70 mx-1.5" />

        <Link
          href="/account/logout"
          className="rounded-full px-3.5 py-2.5 text-[14.5px] font-medium text-slate-400 transition-colors hover:bg-slate-900/4 hover:text-slate-900"
        >
          Sign out
        </Link>
      </nav>
    </aside>
  );
}
