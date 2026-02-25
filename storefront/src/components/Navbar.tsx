"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { Menu, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { NavbarSearch } from "@/components/navbar/NavbarSearch";
import { NavbarUserMenu } from "@/components/navbar/NavbarUserMenu";
import { NavbarShopDropdown } from "@/components/navbar/NavbarShopDropdown";
import { CurrencySwitcher } from "@/components/navbar/CurrencySwitcher";
import { useSiteImages } from "@/contexts/SiteImagesContext";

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
  const { user, isAuthenticated, login, logout } = useAuth();
  const { getSiteImageUrl } = useSiteImages();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileEmail, setMobileEmail] = useState("");
  const [mobilePassword, setMobilePassword] = useState("");
  const [mobileLoginError, setMobileLoginError] = useState("");
  const [mobileSubmitting, setMobileSubmitting] = useState(false);

  async function handleMobileLogin(e: FormEvent) {
    e.preventDefault();
    setMobileLoginError("");
    setMobileSubmitting(true);
    try {
      await login(mobileEmail, mobilePassword);
      setMobileEmail("");
      setMobilePassword("");
      setMobileLoginError("");
      setMobileOpen(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid email or password";
      setMobileLoginError(message);
    } finally {
      setMobileSubmitting(false);
    }
  }

  const itemCount = cart?.item_count ?? 0;

  // Lock body scroll on mobile menu
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="relative z-50 w-full">
        {/* Nav bar - positioned so links align with logo vertical center; 30% opacity, soft edges */}
        <nav
          className="absolute left-0 right-0 top-[50px] md:top-[74px] w-full py-4 md:py-4"
          style={{
            background: "linear-gradient(to bottom, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.3) 20%, rgba(0,0,0,0.3) 80%, rgba(0,0,0,0.12) 100%)",
          }}
        >
          <div className="relative flex items-center justify-end gap-4 px-6 w-full">
            {/* Desktop nav links */}
            <div className="hidden md:flex absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 items-center gap-6 text-white">
            <Link href="/" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Home
            </Link>
            <NavbarShopDropdown />
            <Link href="/limited" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Limited
            </Link>
            <Link href="/help" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Help
            </Link>
            <Link href="/contact" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Contact
            </Link>
            <Link href="/stories" className="hover:opacity-80 py-3 min-h-[44px] flex items-center">
              Stories
            </Link>
            <Link href="/about" className="hover:opacity-80 py-3 min-h-[44px] flex items-center text-white/60">
              About us
            </Link>
          </div>

          {/* Desktop right icons */}
          <div className="hidden md:flex items-center gap-2 text-white shrink-0 pr-6">
            <CurrencySwitcher />
            <NavbarSearch />
            <NavbarUserMenu />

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

          {/* Mobile: hamburger + cart - ml-auto keeps right of logo overlay; 44px min touch targets */}
          <div className="flex md:hidden items-center gap-2 ml-auto text-white">
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2 hover:opacity-80 text-white"
              aria-label="Open menu"
            >
              {mobileOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <button
              onClick={() => {
                setMobileOpen(false);
                openDrawer();
              }}
              className="relative min-h-[44px] min-w-[44px] flex items-center justify-center p-2 hover:opacity-80"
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

        {/* Logo - one layer above nav bar, overlays on top; transparent. Container height chosen so logo center aligns with nav bar center (nav top 50px/74px + half nav height ~38px). */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-transparent">
          <div
            className="px-6 py-4 md:py-4 flex items-center justify-start relative bg-transparent"
            style={{ minHeight: "var(--navbar-logo-container-height)" }}
          >
            <Link
              href="/"
              aria-label="Home"
              className="pointer-events-auto flex items-center shrink-0"
            >
              <Image
                src={getSiteImageUrl("logo")}
                alt="HI Seas Lures"
                width={840}
                height={192}
                className="w-auto max-w-full object-contain md:max-w-[50vw] 2xl:max-w-[840px]"
                style={{ height: "var(--navbar-logo-height)" }}
                priority
              />
            </Link>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 bg-black pt-36 overflow-y-auto md:hidden">
          <div className="px-4 pb-8 space-y-6">
            <nav className="flex flex-col border-b border-white/10 pb-4">
              <Link href="/" className="text-white min-h-[44px] flex items-center py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Home
              </Link>
              <Link href="/shop" className="text-white min-h-[44px] flex items-center py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                All Baits
              </Link>
              <span className="text-xs uppercase tracking-wide text-white/60 py-2 pl-2">
                By Shape
              </span>
              {SHAPES.map((s) => (
                <Link
                  key={s.slug}
                  href={`/shop?shape=${s.slug}`}
                  className="text-white/60 min-h-[44px] flex items-center py-3 border-b border-white/5 pl-4"
                  onClick={() => setMobileOpen(false)}
                >
                  {s.name}
                </Link>
              ))}
              <Link href="/limited" className="text-white min-h-[44px] flex items-center py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Limited Drops
              </Link>
              <Link href="/stories" className="text-white min-h-[44px] flex items-center py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Stories
              </Link>
              <Link href="/about" className="text-white/60 min-h-[44px] flex items-center py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                About us
              </Link>
              <Link href="/help" className="text-white min-h-[44px] flex items-center py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Help
              </Link>
              <Link href="/contact" className="text-white min-h-[44px] flex items-center py-3 border-b border-white/5" onClick={() => setMobileOpen(false)}>
                Contact
              </Link>
            </nav>
            <form action="/search" className="w-full">
              <input
                name="q"
                type="search"
                placeholder="Search products..."
                className="w-full bg-slate-800 border border-white/10 rounded px-4 py-3 text-white text-base"
              />
            </form>
            <div className="border-t border-white/10 pt-4">
              {isAuthenticated ? (
                <>
                  <p className="text-xs text-white/60 mb-3">
                    Signed in as <span className="text-white">{user?.email}</span>
                  </p>
                  <Link
                    href="/account/profile"
                    className="block w-full text-center min-h-[44px] flex items-center justify-center py-3 border border-white/10 rounded mb-2 hover:bg-white/10"
                    onClick={() => setMobileOpen(false)}
                  >
                    My Profile
                  </Link>
                  <button
                    onClick={async () => {
                      await logout();
                      setMobileOpen(false);
                    }}
                    className="w-full min-h-[44px] flex items-center justify-center py-3 border border-white/10 rounded hover:bg-white/10"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <div className="space-y-3">
                  <form onSubmit={handleMobileLogin} className="space-y-3">
                    <div>
                      <input
                        type="email"
                        value={mobileEmail}
                        onChange={(e) => setMobileEmail(e.target.value)}
                        required
                        placeholder="Email"
                        autoComplete="email"
                        className="w-full rounded-md border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30"
                      />
                    </div>
                    <div>
                      <input
                        type="password"
                        value={mobilePassword}
                        onChange={(e) => setMobilePassword(e.target.value)}
                        required
                        placeholder="Password"
                        autoComplete="current-password"
                        className="w-full rounded-md border border-white/10 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30"
                      />
                    </div>
                    {mobileLoginError && (
                      <p className="text-xs text-red-400">{mobileLoginError}</p>
                    )}
                    <button
                      type="submit"
                      disabled={mobileSubmitting}
                      className="w-full rounded-full bg-white px-4 py-3 text-sm font-semibold text-slate-900 transition hover:bg-white/90 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      {mobileSubmitting ? "Logging in\u2026" : "Log in"}
                    </button>
                  </form>
                  <div className="flex justify-between text-xs text-white/60">
                    <Link href="/account/signup" className="hover:text-white min-h-[44px] flex items-center" onClick={() => setMobileOpen(false)}>
                      Create account
                    </Link>
                    <Link href="/account/password-reset" className="hover:text-white min-h-[44px] flex items-center" onClick={() => setMobileOpen(false)}>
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
