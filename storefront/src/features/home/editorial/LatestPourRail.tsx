"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

type Props = {
  children: ReactNode;
};

function ChevronLeft() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="M15 6 9 12l6 6" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export default function LatestPourRail({ children }: Props) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const el = railRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    const threshold = 4;
    setCanScrollLeft(el.scrollLeft > threshold);
    setCanScrollRight(el.scrollLeft < maxScroll - threshold);
  }, []);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;

    updateScrollState();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateScrollState) : null;
    ro?.observe(el);
    Array.from(el.children).forEach((child) => ro?.observe(child));

    window.addEventListener("resize", updateScrollState);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState, children]);

  function scrollByDirection(direction: "prev" | "next") {
    const el = railRef.current;
    if (!el) return;

    const firstCard = el.querySelector<HTMLElement>(".rcard");
    const styles = getComputedStyle(el);
    const gap = Number.parseFloat(styles.columnGap || styles.gap || "0") || 0;
    const cardWidth = firstCard?.offsetWidth ?? el.clientWidth * 0.85;
    const amount = cardWidth + gap;

    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({
      left: direction === "next" ? amount : -amount,
      behavior: reduce ? "auto" : "smooth",
    });
  }

  return (
    <div className="shelf">
      <button
        type="button"
        className="rail-arrow rail-arrow-prev"
        aria-label="Previous latest pour products"
        disabled={!canScrollLeft}
        onClick={() => scrollByDirection("prev")}
      >
        <ChevronLeft />
      </button>
      <button
        type="button"
        className="rail-arrow rail-arrow-next"
        aria-label="Next latest pour products"
        disabled={!canScrollRight}
        onClick={() => scrollByDirection("next")}
      >
        <ChevronRight />
      </button>

      <div className={`rail-fade rail-fade-left${canScrollLeft ? " is-visible" : ""}`} aria-hidden />
      <div className={`rail-fade rail-fade-right${canScrollRight ? " is-visible" : ""}`} aria-hidden />

      <div className="rail" ref={railRef} onScroll={updateScrollState}>
        {children}
      </div>
    </div>
  );
}
