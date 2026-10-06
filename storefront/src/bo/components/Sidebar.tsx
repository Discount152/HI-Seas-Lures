"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Waves } from "lucide-react";
import { NAV_GROUPS, isNavActive } from "@/bo/lib/routes";
import { usePermissions } from "@/bo/hooks/usePermissions";
import { cn } from "@/bo/lib/cn";

export default function Sidebar({
  open,
  setOpen,
}: {
  open: boolean;
  setOpen: (v: boolean) => void;
}) {
  const pathname = usePathname();
  const { can } = usePermissions();

  return (
    <aside className={cn("sidebar", open && "open")}>
      <Link className="brand" href="/bo/dashboard" onClick={() => setOpen(false)}>
        <div className="brand-mark" aria-hidden="true">
          <Waves width={17} height={17} strokeWidth={2.1} />
        </div>
        <div>
          <div className="brand-name">HI Seas Lures</div>
          <div className="brand-sub">Back Office</div>
        </div>
      </Link>

      <nav className="nav">
        {NAV_GROUPS.map((group) => {
          const items = group.items.filter((item) => !item.permission || can(item.permission));
          if (items.length === 0) return null;
          return (
            <div key={group.label}>
              <div className="nav-group-label">{group.label}</div>
              {items.map(({ href, label, icon: Icon, badge }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={cn("nav-item", isNavActive(pathname, href) && "active")}
                >
                  <Icon strokeWidth={1.8} />
                  {label}
                  {badge != null && badge > 0 ? <span className="nav-badge">{badge}</span> : null}
                </Link>
              ))}
            </div>
          );
        })}
      </nav>

      <div className="nav-foot">
        <span className="dot" />
        <span className="t">API connected · Neon</span>
      </div>
    </aside>
  );
}
