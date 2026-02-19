"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

type Props = {
  items: BreadcrumbItem[];
  /** Optional class for the nav wrapper (e.g. mb-6 for spacing below) */
  className?: string;
};

/**
 * Breadcrumb nav — place below the hero, at the top of main content.
 * Last item typically has no href (current page). Uses dark text on light (surface-wash).
 */
export default function Breadcrumbs({ items, className = "mb-6" }: Props) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className={`text-sm text-slate-500 ${className}`}>
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => {
          const isLast = i === items.length - 1;
          return (
            <li key={i} className="flex items-center gap-1.5">
              {i > 0 && (
                <ChevronRight
                  size={14}
                  className="shrink-0 text-slate-400"
                  aria-hidden
                />
              )}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="hover:text-slate-900 transition-colors min-h-[44px] flex items-center"
                >
                  {item.label}
                </Link>
              ) : (
                <span className={isLast ? "text-slate-900 font-medium" : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
