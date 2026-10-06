"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { fetchSearchSuggest, type SearchSuggestion } from "@/lib/api";
import { useCopy } from "@/hooks/useCopy";
import {
  chromeInput,
  chromeMutedText,
  chromePanel,
  chromeSuggestItem,
  chromeTrigger,
} from "./chrome-styles";

const NARROW_MQ = "(max-width: 767px)";

export function NavbarSearch() {
  const [searchOpen, setSearchOpen] = useState(false);
  const [isNarrow, setIsNarrow] = useState(false);
  const [panelTop, setPanelTop] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [suggestLoading, setSuggestLoading] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchPlaceholder = useCopy("nav.search_placeholder", "Search products...");

  useEffect(() => {
    const mq = window.matchMedia(NARROW_MQ);
    const update = () => setIsNarrow(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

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
      if (e.key === "Escape" && searchOpen) {
        setSearchOpen(false);
      }
      if (
        !isNarrow &&
        e.key === "/" &&
        !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName ?? "")
      ) {
        e.preventDefault();
        setSearchOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [searchOpen, isNarrow]);

  useEffect(() => {
    if (!isNarrow || !searchOpen) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [searchOpen, isNarrow]);

  useEffect(() => {
    if (!searchOpen || !isNarrow) return;

    function syncPanelTop() {
      const header = searchRef.current?.closest("header");
      setPanelTop(header ? Math.round(header.getBoundingClientRect().bottom) : 0);
    }

    syncPanelTop();

    const header = searchRef.current?.closest("header");
    const ro = header ? new ResizeObserver(syncPanelTop) : null;
    if (header) ro?.observe(header);

    window.addEventListener("resize", syncPanelTop);
    window.addEventListener("scroll", syncPanelTop, { passive: true });

    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", syncPanelTop);
      window.removeEventListener("scroll", syncPanelTop);
    };
  }, [searchOpen, isNarrow]);

  const showSuggestions = searchOpen && searchQuery.trim().length > 0;

  function toggleSearch() {
    setSearchOpen((open) => {
      const next = !open;
      if (next) setTimeout(() => searchInputRef.current?.focus(), 50);
      else setSearchQuery("");
      return next;
    });
  }

  const searchForm = (
    <form
      action="/search"
      method="get"
      className="relative w-full min-w-0"
      onSubmit={() => setSearchOpen(false)}
    >
      <input
        ref={searchInputRef}
        name="q"
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={searchPlaceholder}
        className={chromeInput}
        autoComplete="off"
        autoFocus={searchOpen}
      />
    </form>
  );

  const suggestionsList = showSuggestions ? (
    <div
      className={`mt-1 ${chromePanel} z-[130] max-h-60 overflow-y-auto overflow-x-hidden rounded-sm`}
    >
      {suggestLoading ? (
        <div className={`px-3 py-4 text-center text-sm ${chromeMutedText}`}>Searching…</div>
      ) : suggestions.length === 0 ? (
        <div className={`px-3 py-4 text-sm ${chromeMutedText}`}>No suggestions</div>
      ) : (
        <ul className="py-1">
          {suggestions.map((s) => (
            <li key={`${s.type}-${s.slug}`}>
              <Link
                href={s.type === "product" ? `/products/${s.slug}` : `/category/${s.slug}`}
                className={chromeSuggestItem}
                onClick={() => setSearchOpen(false)}
              >
                {s.name}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  ) : null;

  const triggerClass = isNarrow ? `${chromeTrigger} shrink-0` : chromeTrigger;

  return (
    <div className={`relative flex items-center ${isNarrow ? "shrink-0" : ""}`} ref={searchRef}>
      {searchOpen && !isNarrow && (
        <div className="absolute right-full mr-3 w-48 sm:w-64 z-[130] max-w-[calc(100vw-6rem)]">
          {searchForm}
          {suggestionsList}
        </div>
      )}
      {searchOpen && isNarrow && (
        <div
          className="fixed inset-x-0 z-[55] max-w-[100vw] overflow-x-hidden border-b border-[rgba(33,27,21,0.12)] bg-[#f3ede2] px-4 py-3 shadow-lg"
          style={{ top: panelTop }}
        >
          {searchForm}
          {suggestionsList}
        </div>
      )}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          toggleSearch();
        }}
        className={triggerClass}
        title={isNarrow ? "Search" : "Search (press /)"}
        aria-label="Search"
        aria-expanded={searchOpen}
        aria-haspopup="dialog"
      >
        <Search size={isNarrow ? 22 : 24} aria-hidden />
      </button>
    </div>
  );
}
