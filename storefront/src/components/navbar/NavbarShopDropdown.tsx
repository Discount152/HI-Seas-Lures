"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";

const SHAPES = [
  { slug: "curly_tail_grub", name: "Curly Tail Grub" },
  { slug: "bloodworm", name: "Bloodworm" },
  { slug: "silverfish", name: "Silverfish" },
  { slug: "shrimp", name: "Shrimp" },
  { slug: "paddletail", name: "Paddletail" },
  { slug: "crab", name: "Crab" },
];

export function NavbarShopDropdown() {
  const [shopOpen, setShopOpen] = useState(false);
  const shopRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (shopRef.current && !shopRef.current.contains(e.target as Node))
        setShopOpen(false);
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  return (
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
      {shopOpen && (
        <div className="absolute left-0 mt-2 min-w-[200px] rounded-md bg-slate-800 border border-white/10 py-2 text-sm z-[100]">
          <Link
            href="/shop"
            className="block px-4 py-3 hover:bg-white/10"
            onClick={() => setShopOpen(false)}
          >
            All Baits
          </Link>
          <Link
            href="/category"
            className="block px-4 py-3 hover:bg-white/10"
            onClick={() => setShopOpen(false)}
          >
            Categories
          </Link>
          <div className="px-4 py-2 text-xs uppercase tracking-wide text-white/60">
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
          <span className="block px-4 py-3 text-white/60 cursor-not-allowed">
            Bundles (Coming soon)
          </span>
        </div>
      )}
    </div>
  );
}
