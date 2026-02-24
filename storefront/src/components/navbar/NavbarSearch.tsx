"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { fetchSearchSuggest, type SearchSuggestion } from "@/lib/api";

export function NavbarSearch() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSuggestions([]);
      return;
    }
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setSuggestLoading(true);
      fetchSearchSuggest(q, 5)
        .then((data) => setSuggestions(data.suggestions))
        .catch(() => setSuggestions([]))
        .finally(() => setSuggestLoading(false));
      debounceRef.current = null;
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchQuery]);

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

  const showSuggestions = searchOpen && searchQuery.trim().length > 0;

  return (
    <div className="relative flex items-center">
      {searchOpen && (
        <div ref={searchRef} className="absolute right-full mr-3 w-48 sm:w-64">
          <form action="/search" method="get" className="relative">
            <input
              ref={searchInputRef}
              name="q"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products..."
              className="w-full bg-slate-800 border border-white/10 rounded px-3 py-2 text-white text-sm"
              autoComplete="off"
              autoFocus
            />
          </form>
          {showSuggestions && (
            <div className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-white/10 rounded shadow-lg z-50 max-h-60 overflow-y-auto">
              {suggestLoading ? (
                <div className="px-3 py-4 text-center text-white/60 text-sm">Searching…</div>
              ) : suggestions.length === 0 ? (
                <div className="px-3 py-4 text-white/60 text-sm">No suggestions</div>
              ) : (
                <ul className="py-1">
                  {suggestions.map((s) => (
                    <li key={`${s.type}-${s.slug}`}>
                      <Link
                        href={s.type === "product" ? `/products/${s.slug}` : `/category/${s.slug}`}
                        className="block px-3 py-2 text-white text-sm hover:bg-white/10 truncate"
                        onClick={() => setSearchOpen(false)}
                      >
                        {s.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
      <button
        onClick={(e) => {
          e.stopPropagation();
          setSearchOpen(!searchOpen);
          if (!searchOpen) setTimeout(() => searchInputRef.current?.focus(), 50);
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
