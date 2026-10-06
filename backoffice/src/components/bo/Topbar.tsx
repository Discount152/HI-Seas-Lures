"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, Bell, LogOut, Wrench, BookOpen } from "lucide-react";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { logoutUrl, adminUrl, docsBaseUrl } from "@/lib/urls";
import { SHOW_EMERGENCY_ADMIN } from "@/lib/flags";
import { useMe } from "@/components/bo/me-context";
import { crumbForPath } from "@/lib/routes";

export default function Topbar({
  sidebarOpen,
  setSidebarOpen,
}: {
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
}) {
  const pathname = usePathname();
  const me = useMe();
  const crumbs = crumbForPath(pathname);
  const logout = logoutUrl();
  const admin = adminUrl();

  const displayName = (me.name?.trim() || me.email?.trim() || "Staff").toString();
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const showEmergencyAdmin = SHOW_EMERGENCY_ADMIN && me.can_emergency_admin;
  const roleLabel = me.role || (me.is_superuser ? "Admin" : "Staff");

  return (
    <header className="topbar">
      <button
        type="button"
        className="menu-btn"
        data-menu
        aria-label="Toggle menu"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <Menu strokeWidth={2} />
      </button>

      <div className="crumbs">
        {crumbs.map((c, i) => (
          <span key={c.href} className="inline-flex items-center gap-2">
            {i > 0 ? <span className="sep">/</span> : null}
            {i === crumbs.length - 1 ? (
              <span className="cur">{c.label}</span>
            ) : (
              <Link href={c.href}>{c.label}</Link>
            )}
          </span>
        ))}
      </div>

      <div className="topbar-spacer" />

      <div className="search">
        <Search strokeWidth={2} />
        <input type="text" placeholder="Search…" aria-label="Search" />
        <kbd>⌘K</kbd>
      </div>

      <div className="vr" />

      <a href={docsBaseUrl()} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Docs">
        <BookOpen strokeWidth={1.9} />
      </a>

      <button type="button" className="icon-btn" aria-label="Notifications">
        <Bell strokeWidth={1.9} />
      </button>

      <div className="vr" />

      <Dropdown
        align="right"
        button={({ toggle }) => (
          <button type="button" className="user" onClick={toggle}>
            <div className="avatar">{initials || "S"}</div>
            <div className="hidden sm:block text-left">
              <div className="nm">{displayName}</div>
              <div className="rl">{roleLabel}</div>
            </div>
            <svg className="chev" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        )}
      >
        {({ close }) => (
          <>
            {showEmergencyAdmin && admin ? (
              <DropdownItem href={admin} onClick={close}>
                <Wrench className="h-4 w-4 text-[var(--muted)]" />
                Emergency Admin
              </DropdownItem>
            ) : null}
            <DropdownItem href={logout} onClick={close} danger>
              <LogOut className="h-4 w-4 text-red-500" />
              Log out
            </DropdownItem>
          </>
        )}
      </Dropdown>
    </header>
  );
}
