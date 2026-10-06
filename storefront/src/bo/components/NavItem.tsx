"use client";

import Link from "next/link";
import { memo } from "react";
import { cn } from "@/bo/lib/cn";

export type NavItemProps = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active?: boolean;
  collapsed?: boolean;
  onNavigate?: () => void;
};

function NavItem({ href, label, icon: Icon, active, collapsed, onNavigate }: NavItemProps) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      title={label}
      className={cn(
        "relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
        "text-gray-700 hover:bg-indigo-500 hover:text-white",
        active && "bg-teal-500 text-white",
        !active && !collapsed && "group"
      )}
    >
      <Icon className={cn("h-5 w-5 flex-shrink-0", active ? "text-white" : "text-gray-600 group-hover:text-white")} />

      <span
        className={cn(
          collapsed && "hidden lg:inline-block lg:w-0 lg:overflow-hidden lg:opacity-0"
        )}
      >
        {label}
      </span>

      {collapsed ? <span className="sr-only">{label}</span> : null}
    </Link>
  );
}

// Memoize to prevent unnecessary re-renders when sidebar state changes
export default memo(NavItem);
