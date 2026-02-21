"use client";

import { useState, useRef, useEffect } from "react";
import { Search } from "lucide-react";

export function NavbarSearch() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLFormElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        searchRef.current &&
        !searchRef.current.contains(e.target as Node) &&
        searchOpen
      ) {
        setSearchOpen(false);
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [searchOpen]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setSearchOpen(false);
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

  return (
    <div className="relative flex items-center">
      {searchOpen && (
        <form
          ref={searchRef}
          action="/search"
          method="get"
          className="absolute right-full mr-3"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            ref={searchInputRef}
            name="q"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products..."
            className="w-48 sm:w-64 bg-slate-800 border border-white/10 rounded px-3 py-2 text-white text-sm"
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
  );
}
