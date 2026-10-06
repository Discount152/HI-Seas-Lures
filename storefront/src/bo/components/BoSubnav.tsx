"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/bo/lib/cn";

export type BoSubnavTab = {
  href: string;
  label: string;
  icon?: React.ReactNode;
  match?: (pathname: string) => boolean;
};

export default function BoSubnav({ tabs }: { tabs: BoSubnavTab[] }) {
  const pathname = usePathname();

  return (
    <nav className="subnav">
      {tabs.map(({ href, label, icon, match }) => {
        const isActive = match ? match(pathname) : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} className={cn(isActive && "on")}>
            {icon}
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
