"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/hooks/useCart";
import { useCopy } from "@/hooks/useCopy";
import { useStorefrontNavItems } from "@/hooks/useStorefrontNavItems";
import { useSiteImages } from "@/contexts/SiteImagesContext";
import { NavbarSearch } from "@/components/navbar/NavbarSearch";
import { NavbarUserMenu } from "@/components/navbar/NavbarUserMenu";

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  );
}

export default function EditorialHeader() {
  const { cart, openDrawer } = useCart();
  const { getSiteImageUrl, getSiteImageObjectPosition } = useSiteImages();
  const [solid, setSolid] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const navCart = useCopy("nav.cart", "Cart");
  const navOpenMenu = useCopy("nav.open_menu", "Open menu");
  const navWishlist = useCopy("nav.wishlist", "Wishlist");
  const brandLabel = useCopy("nav.brand_top", "HI Seas Lures");

  const logoUrl = getSiteImageUrl("logo");
  const logoPosition = getSiteImageObjectPosition("logo");
  const itemCount = cart?.item_count ?? 0;

  const navItems = useStorefrontNavItems();

  useEffect(() => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    function onScroll() {
      setSolid(window.scrollY > window.innerHeight * 0.72);
    }
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    void reduce;
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <header className={`site${solid ? " solid" : ""}`}>
      <div className="wrap bar">
        <Link className="brandmk" href="/" aria-label={brandLabel}>
          {logoUrl ? (
            <img
              className="brand-logo"
              src={logoUrl}
              alt={brandLabel}
              style={logoPosition ? { objectPosition: logoPosition } : undefined}
            />
          ) : (
            <>
              <span className="mk" aria-hidden>
                HI
              </span>
              <span className="nm">
                <span className="nm-top">HI Seas</span>
                <span className="nm-btm">Lures</span>
              </span>
            </>
          )}
        </Link>

        <nav className="nav">
          {navItems.map((item) => (
            <Link key={item.href + item.label} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="actions">
          <NavbarSearch />
          <NavbarUserMenu />
          <button type="button" className="icn" onClick={openDrawer} aria-label={navCart}>
            <CartIcon />
            {itemCount > 0 ? <span className="cnt">{itemCount > 99 ? "99+" : itemCount}</span> : null}
          </button>
          <button
            type="button"
            className="icn menu-btn"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={navOpenMenu}
            aria-expanded={menuOpen}
          >
            <MenuIcon open={menuOpen} />
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div className="mobile-menu">
          {navItems.map((item) => (
            <Link key={`m-${item.href}${item.label}`} href={item.href} onClick={() => setMenuOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link href="/account/wishlist" onClick={() => setMenuOpen(false)}>
            {navWishlist}
          </Link>
        </div>
      ) : null}
    </header>
  );
}
