"use client";

import { usePathname } from "next/navigation";
import { NAV } from "@/lib/routes";
import { Button } from "@/components/ui/Button";
import NavItem from "@/components/bo/NavItem";
import { usePermissions } from "@/hooks/usePermissions";
import { cn } from "@/lib/cn";

export default function Sidebar({
  open,
  setOpen,
  collapsed,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
  collapsed: boolean;
}) {
  const pathname = usePathname();
  const { can } = usePermissions();

  const visibleNav = NAV.filter((item) => {
    const perm = item.permission;
    return !perm || can(perm);
  });

  return (
    <aside className={cn("bg-white h-screen fixed w-64 z-40", open ? "block" : "hidden lg:block")}>
      {/* HI Seas Lures Branding */}
      <div className="px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="h-8 w-8 rounded bg-gradient-to-br from-indigo-500 to-teal-500 flex-shrink-0"></div>
          <span className={cn("text-lg font-semibold text-gray-900", collapsed && "hidden lg:block lg:w-0 lg:overflow-hidden lg:opacity-0")}>
            HI Seas Lures
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="px-3 py-4 space-y-1">
        {visibleNav.map(({ href, label, icon }) => (
          <NavItem
            key={href}
            href={href}
            label={label}
            icon={icon}
            active={pathname === href}
            collapsed={collapsed}
            onNavigate={() => setOpen(false)}
          />
        ))}
      </nav>

      {/* Mobile close button */}
      {open && (
        <div className="lg:hidden px-3 py-4 border-t border-gray-200">
          <Button variant="ghost" size="sm" className="w-full" onClick={() => setOpen(false)}>
            Close
          </Button>
        </div>
      )}
    </aside>
  );
}
