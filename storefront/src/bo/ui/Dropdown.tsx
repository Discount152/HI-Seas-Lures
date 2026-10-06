"use client";

import * as React from "react";
import { cn } from "@/bo/lib/cn";

function useOnClickOutside(ref: React.RefObject<HTMLElement | null>, onOutside: () => void) {
  React.useEffect(() => {
    function handler(e: MouseEvent) {
      const el = ref.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) onOutside();
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onOutside]);
}

export function Dropdown({
  button,
  children,
  align = "right",
}: {
  button: (props: { open: boolean; toggle: () => void }) => React.ReactNode;
  children: (props: { close: () => void }) => React.ReactNode;
  align?: "left" | "right";
}) {
  const [open, setOpen] = React.useState(false);
  const wrapRef = React.useRef<HTMLDivElement>(null);

  useOnClickOutside(wrapRef, () => setOpen(false));

  return (
    <div ref={wrapRef} className="relative inline-block">
      {button({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div className={cn("absolute z-50 mt-2 min-w-[220px] rounded-lg bg-white border border-gray-200 shadow-lg overflow-hidden", align === "right" ? "right-0" : "left-0")}>
          <div className="p-2">{children({ close: () => setOpen(false) })}</div>
        </div>
      )}
    </div>
  );
}

export function DropdownItem({
  href,
  onClick,
  children,
  danger,
}: {
  href?: string;
  onClick?: () => void;
  children: React.ReactNode;
  danger?: boolean;
}) {
  const base = "w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm transition";
  const cls = danger ? "text-red-600 hover:bg-red-50" : "text-gray-700 hover:bg-gray-100";

  if (href) {
    return (
      <a href={href} className={cn(base, cls)} onClick={onClick}>
        {children}
      </a>
    );
  }

  return (
    <button type="button" onClick={onClick} className={cn(base, cls)}>
      {children}
    </button>
  );
}
