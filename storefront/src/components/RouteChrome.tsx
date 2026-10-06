"use client";

import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

/**
 * The homepage ("/") ships its own editorial header + footer (see
 * src/features/home/editorial). Every other route keeps the shared
 * storefront Navbar / Footer. These gates keep that swap in one place
 * so we never render two headers/footers at once.
 */
export function GlobalNavbar() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <Navbar />;
}

export function GlobalFooter() {
  const pathname = usePathname();
  if (pathname === "/") return null;
  return <Footer />;
}
