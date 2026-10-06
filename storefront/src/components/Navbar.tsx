"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Heart, Menu, ShoppingBag, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useCopy } from "@/hooks/useCopy";
import { useStorefrontNavItems } from "@/hooks/useStorefrontNavItems";
import { NavbarSearch } from "@/components/navbar/NavbarSearch";
import { NavbarUserMenu } from "@/components/navbar/NavbarUserMenu";
import { CurrencySwitcher } from "@/components/navbar/CurrencySwitcher";

function WaveIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M2 8c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 5 2 2.5-2 5-2" />
      <path d="M2 14c2.5 0 2.5 2 5 2s2.5-2 5-2 2.5 2 5 2 2.5-2 5-2" />
    </svg>
  );
}

export default function Navbar() {
  const { cart, openDrawer } = useCart();
  const headerRef = useRef<HTMLElement>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [headerBottom, setHeaderBottom] = useState(0);
  const brandTop = useCopy("nav.brand_top", "HI Seas Lures");
  const brandBottom = useCopy("nav.brand_bottom", "Kona - Hawai'i");
  const navWishlist = useCopy("nav.wishlist", "Wishlist");
  const navCart = useCopy("nav.cart", "Cart");
  const navOpenMenu = useCopy("nav.open_menu", "Open menu");

  const itemCount = cart?.item_count ?? 0;
  const navItems = useStorefrontNavItems();

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && mobileOpen) setMobileOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    function syncHeaderBottom() {
      const el = headerRef.current;
      if (!el) return;
      setHeaderBottom(Math.round(el.getBoundingClientRect().bottom));
    }

    syncHeaderBottom();

    const ro = new ResizeObserver(syncHeaderBottom);
    ro.observe(header);
    window.addEventListener("resize", syncHeaderBottom);
    window.addEventListener("scroll", syncHeaderBottom, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener("resize", syncHeaderBottom);
      window.removeEventListener("scroll", syncHeaderBottom);
    };
  }, []);

  return (
    <header ref={headerRef} className="absolute inset-x-0 top-0 z-50 text-white">
      <nav className="px-6 py-5 lg:px-8">
        <div className="mx-auto flex max-w-7xl items-center gap-6">
          <Link href="/" className="flex shrink-0 items-center gap-3" aria-label={brandTop}>
            <span className="hs-wave-mark">
              <WaveIcon />
            </span>
            <span>
              <span className="block text-sm font-black uppercase leading-none tracking-[0.18em] text-white">
                {brandTop}
              </span>
              <span className="mt-1 block text-[0.62rem] font-semibold uppercase tracking-[0.32em] text-white/60">
                {brandBottom}
              </span>
            </span>
          </Link>

          <div className="hidden items-center gap-6 text-sm font-semibold text-white/90 md:flex">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition hover:text-white/72"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <div className="ml-auto hidden items-center gap-2 md:flex">
            <CurrencySwitcher />
            <NavbarSearch />
            <Link
              href="/account/wishlist"
              className="grid h-11 w-11 place-items-center rounded-full transition hover:bg-white/10"
              aria-label={navWishlist}
            >
              <Heart className="h-5 w-5" strokeWidth={1.8} />
            </Link>
            <NavbarUserMenu />
            <button
              type="button"
              onClick={openDrawer}
              className="relative grid h-11 w-11 cursor-pointer place-items-center rounded-full transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              aria-label={navCart}
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
              {itemCount > 0 && (
                <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--teal)] px-1 text-[0.65rem] font-black text-[var(--sea-950)]">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </button>
          </div>

          <div className="ml-auto flex items-center gap-2 md:hidden">
            <NavbarSearch />
            <NavbarUserMenu />
            <button
              type="button"
              onClick={openDrawer}
              className="relative grid h-11 w-11 cursor-pointer place-items-center rounded-full transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              aria-label={navCart}
            >
              <ShoppingBag className="h-5 w-5" strokeWidth={1.8} />
              {itemCount > 0 && (
                <span className="absolute right-1 top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[var(--teal)] px-1 text-[0.65rem] font-black text-[var(--sea-950)]">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((open) => !open)}
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/30"
              aria-label={navOpenMenu}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      {mobileOpen && (
        <div
          className="fixed inset-x-0 bottom-0 z-40 bg-[var(--sea-950)] px-6 pb-10 md:hidden"
          style={{ top: headerBottom }}
        >
          <nav className="flex flex-col divide-y divide-white/10 border-y border-white/10">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="py-4 text-lg font-semibold text-white"
                onClick={() => setMobileOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/account/wishlist"
              className="py-4 text-lg font-semibold text-white"
              onClick={() => setMobileOpen(false)}
            >
              {navWishlist}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
