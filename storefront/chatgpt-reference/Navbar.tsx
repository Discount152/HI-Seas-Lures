/**
 * storefront/src/components/Navbar.tsx
 * Full file for ChatGPT — layout/UI tweaks, diff reference
 *
 * KEY SECTIONS (for incremental edits):
 * - Outer header wrapper: <nav className="...">
 * - Inner container: <div className="max-w-6xl...">
 * - Desktop nav link row: <div className="hidden md:flex...">
 * - Mobile menu wrapper: <div className="fixed inset-0...">
 * - Shop dropdown: <div className="absolute left-0 mt-2...">
 */

"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, User, Menu, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { djangoMediaUrl } from "@/lib/django";

const SHAPES = [
  { slug: "curly_tail_grub", name: "Curly Tail Grub" },
  { slug: "bloodworm", name: "Bloodworm" },
  { slug: "silverfish", name: "Silverfish" },
  { slug: "shrimp", name: "Shrimp" },
  { slug: "paddletail", name: "Paddletail" },
  { slug: "crab", name: "Crab" },
];

export default function Navbar() {
  const { cart, openDrawer } = useCart();
  const { user, isAuthenticated, logout } = useAuth();
  const [shopOpen, setShopOpen] = useState(false);
  const [userOpen, setUserOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const shopRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLFormElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const itemCount = cart?.item_count ?? 0;

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (shopRef.current && !shopRef.current.contains(e.target as Node))
        setShopOpen(false);
      if (userRef.current && !userRef.current.contains(e.target as Node))
        setUserOpen(false);
      if (
        searchRef.current &&
        !searchRef.current.contains(e.target as Node) &&
        searchOpen
      )
        setSearchOpen(false);
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [searchOpen]);

  // Keyboard shortcuts
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
      if (
        e.key === "/" &&
        !["INPUT", "TEXTAREA"].includes(
          (document.activeElement?.tagName ?? "")
        )
      ) {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, []);

  // Lock body scroll on mobile menu
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      {/* OUTER HEADER WRAPPER */}
      <nav
        className="w-full bg-black relative z-50 py-4 md:py-4"
        style={{ boxShadow: "0 -1px 0 0 white" }}
      >
        {/* INNER CONTAINER */}
        <div className="max-w-6xl 2xl:max-w-7xl mx-auto px-4 flex items-center justify-between gap-4 w-full">
          {/* Logo */}
          <Link href="/" className="flex items-center shrink-0" aria-label="Home">
            <img
              src={djangoMediaUrl("/static/store/images/logo.png")}
              alt="HI Seas Lures"
              className="h-36 md:h-48 w-auto object-contain max-w-[660px] md:max-w-[840px]"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = "none";
              }}
            />
          </Link>

          {/* DESKTOP NAV LINK ROW */}
          <div className="hidden md:flex flex-1 justify-center items-center gap-6 text-white">
            <Link href="/" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Home
            </Link>
            <div className="relative" ref={shopRef}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShopOpen(!shopOpen);
                }}
                className="inline-flex items-center gap-1 hover:opacity-80 py-3 min-h-[44px]"
              >
                <span>Shop</span>
                <span className="text-xs">▼</span>
              </button>
              {/* SHOP DROPDOWN */}
              {shopOpen && (
                <div className="absolute left-0 mt-2 min-w-[200px] rounded-md bg-gray-800 border border-white/10 py-2 text-sm z-[100]">
                  <Link
                    href="/shop"
                    className="block px-4 py-3 hover:bg-white/10"
                    onClick={() => setShopOpen(false)}
                  >
                    All Baits
                  </Link>
                  <div className="px-4 py-2 text-xs uppercase tracking-wide muted">
                    By Shape
                  </div>
                  {SHAPES.map((s) => (
                    <Link
                      key={s.slug}
                      href={`/shop?shape=${s.slug}#shape-${s.slug}`}
                      className="block px-4 py-2 hover:bg-white/10 pl-6"
                      onClick={() => setShopOpen(false)}
                    >
                      {s.name}
                    </Link>
                  ))}
                  <hr className="my-1 border-white/10" />
                  <Link
                    href="/limited"
                    className="block px-4 py-3 hover:bg-white/10"
                    onClick={() => setShopOpen(false)}
                  >
                    Limited Drops
                  </Link>
                  <Link
                    href="/colors"
                    className="block px-4 py-3 hover:bg-white/10"
                    onClick={() => setShopOpen(false)}
                  >
                    Color Library
                  </Link>
                  <span className="block px-4 py-3 muted cursor-not-allowed">
                    Bundles (Coming soon)
                  </span>
                </div>
              )}
            </div>
            <Link href="/limited" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Limited
            </Link>
            <Link href="/contact" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Contact
            </Link>
            <Link href="/stories" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Stories
            </Link>
            <Link href="/about" className="hover:opacity-80 py-3 min-h-[44px] flex items-center muted">
              About us
            </Link>
          </div>

          {/* Desktop right icons */}
          <div className="hidden md:flex items-center gap-2 text-white shrink-0">
            {/* Search */}
            <div className="relative flex items-center">
              {searchOpen && (
                <form
                  ref={searchRef}
                  action="/search"
                  method="get"
                  className="absolute right-8"
                  onClick={(e) => e.stopPropagation()}
                >
                  <input
                    ref={searchInputRef}
                    name="q"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search products..."
                    className="w-48 sm:w-64 bg-gray-800 border border-white/10 rounded px-3 py-2 text-white text-sm"
                    autoComplete="off"
                    autoFocus
                  />
                </form>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setSearchOpen(!searchOpen);
                  if (!searchOpen)
                    setTimeout(() => searchInputRef.current?.focus(), 50);
                }}
                className="p-3 hover:opacity-80"
                title="Search (press /)"
                aria-label="Search"
              >
                <Search size={24} />
              </button>
            </div>

            {/* User */}
            <div className="relative" ref={userRef}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setUserOpen(!userOpen);
                }}
                className="p-3 hover:opacity-80"
                title="Account"
                aria-label="Account"
              >
                <User size={24} />
              </button>
              {userOpen && (
                <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl bg-gray-900 border border-white/10 p-4 z-[100]">
                  {isAuthenticated ? (
                    <>
                      <p className="text-xs text-white/60 mb-3">
                        Signed in as{" "}
                        <span className="text-white">{user?.email}</span>
                      </p>
                      <Link
                        href="/account/profile"
                        className="block w-full text-center py-3 border border-white/10 rounded mb-2 hover:bg-white/10"
                        onClick={() => setUserOpen(false)}
                      >
                        My Profile
                      </Link>
                      <button
                        onClick={async () => {
                          await logout();
                          setUserOpen(false);
                        }}
                        className="w-full py-3 border border-white/10 rounded hover:bg-white/10"
                      >
                        Log out
                      </button>
                    </>
                  ) : (
                    <div className="space-y-3">
                      <Link
                        href="/account/login"
                        className="block w-full text-center py-3 bg-white text-black rounded font-medium hover:bg-white/90"
                        onClick={() => setUserOpen(false)}
                      >
                        Log in
                      </Link>
                      <div className="flex justify-between text-xs text-white/60">
                        <Link
                          href="/account/signup"
                          className="hover:text-white"
                          onClick={() => setUserOpen(false)}
                        >
                          Create account
                        </Link>
                        <Link
                          href="/account/password-reset"
                          className="hover:text-white"
                          onClick={() => setUserOpen(false)}
                        >
                          Forgot password?
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Cart */}
            <button
              onClick={openDrawer}
              className="relative p-3 hover:opacity-80 transition-opacity"
              title="Shopping Cart"
              aria-label="Shopping Cart"
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  d="M9 22a1 1 0 100-2 1 1 0 000 2zM20 22a1 1 0 100-2 1 1 0 000 2zM1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {itemCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-white text-black text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </button>
          </div>

          {/* Mobile: hamburger + cart */}
          <div className="flex md:hidden items-center gap-2">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-3 hover:opacity-80"
              aria-label="Open menu"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                openDrawer();
              }}
              className="relative p-3 hover:opacity-80"
              aria-label="Shopping Cart"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 22a1 1 0 100-2 1 1 0 000 2zM20 22a1 1 0 100-2 1 1 0 000 2zM1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"
                  stroke="white"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              {itemCount > 0 && (
                <span className="absolute top-1 right-1 bg-white text-black text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* MOBILE MENU WRAPPER */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black pt-36 overflow-y-auto md:hidden">
          <div className="px-4 pb-8 space-y-6">
            <nav className="flex flex-col border-b border-white/10 pb-4">
              <Link href="/" className="text-white py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Home
              </Link>
              <Link href="/shop" className="text-white py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                All Baits
              </Link>
              <span className="text-xs uppercase tracking-wide muted py-2 pl-2">
                By Shape
              </span>
              {SHAPES.map((s) => (
                <Link
                  key={s.slug}
                  href={`/shop?shape=${s.slug}`}
                  className="muted py-3 border-b border-white/5 pl-4"
                  onClick={() => setMobileOpen(false)}
                >
                  {s.name}
                </Link>
              ))}
              <Link href="/limited" className="text-white py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Limited Drops
              </Link>
              <Link href="/stories" className="text-white py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Stories
              </Link>
              <Link href="/about" className="muted py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                About us
              </Link>
              <Link href="/contact" className="text-white py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Contact
              </Link>
            </nav>
            <form action="/search" className="w-full">
              <input
                name="q"
                type="search"
                placeholder="Search products..."
                className="w-full bg-gray-800 border border-white/10 rounded px-4 py-3 text-white text-base"
              />
            </form>
            <div className="border-t border-white/10 pt-4">
              {isAuthenticated ? (
                <>
                  <p className="text-xs muted mb-3">
                    Signed in as <span className="text-white">{user?.email}</span>
                  </p>
                  <Link
                    href="/account/profile"
                    className="block w-full text-center py-3 border border-white/10 rounded mb-2 hover:bg-white/10"
                    onClick={() => setMobileOpen(false)}
                  >
                    My Profile
                  </Link>
                  <button
                    onClick={async () => {
                      await logout();
                      setMobileOpen(false);
                    }}
                    className="w-full py-3 border border-white/10 rounded hover:bg-white/10"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <div className="space-y-3">
                  <Link
                    href="/account/login"
                    className="block w-full text-center py-3 bg-white text-black rounded font-medium"
                    onClick={() => setMobileOpen(false)}
                  >
                    Log in
                  </Link>
                  <div className="flex justify-between text-xs muted">
                    <Link href="/account/signup" className="hover:text-white" onClick={() => setMobileOpen(false)}>
                      Create account
                    </Link>
                    <Link href="/account/password-reset" className="hover:text-white" onClick={() => setMobileOpen(false)}>
                      Forgot password?
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
