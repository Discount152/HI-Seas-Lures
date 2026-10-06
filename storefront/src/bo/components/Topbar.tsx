"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, Bell, LogOut, Wrench, BookOpen, User, MessageSquare } from "lucide-react";
import { Dropdown, DropdownItem } from "@/bo/ui/Dropdown";
import { logoutUrl, adminUrl, docsBaseUrl } from "@/bo/lib/urls";
import { SHOW_EMERGENCY_ADMIN } from "@/bo/lib/flags";
import { useMe } from "@/bo/components/me-context";
import { crumbForPath } from "@/bo/lib/routes";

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
          <span key={c.href}>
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
        <input type="text" placeholder="Search orders, products, customers…" aria-label="Search" />
      </div>

      <a href={docsBaseUrl()} target="_blank" rel="noopener noreferrer" className="icon-btn" title="Docs">
        <BookOpen strokeWidth={1.9} />
      </a>

      <button type="button" className="icon-btn" title="Messages" aria-label="Messages">
        <MessageSquare strokeWidth={1.9} />
      </button>

      <button type="button" className="icon-btn" title="Notifications" aria-label="Notifications">
        <span className="ping" />
        <Bell strokeWidth={1.9} />
      </button>

      <div className="vr" />

      <Dropdown
        align="right"
        button={({ toggle }) => (
          <button type="button" className="user" onClick={toggle}>
            <div className="avatar">{initials || "S"}</div>
            <div>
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
            <DropdownItem href="/bo/profile" onClick={close}>
              <User strokeWidth={1.8} />
              My profile
            </DropdownItem>
            {showEmergencyAdmin && admin ? (
              <DropdownItem href={admin} onClick={close}>
                <Wrench strokeWidth={1.8} />
                Emergency Admin
              </DropdownItem>
            ) : null}
            <DropdownItem href={logout} onClick={close} danger>
              <LogOut strokeWidth={1.8} />
              Log out
            </DropdownItem>
          </>
        )}
      </Dropdown>
    </header>
  );
}
