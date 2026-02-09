"use client";

import { usePathname } from "next/navigation";
import { Menu, Search, MessageSquare, Bell, LogOut, User, Wrench, BookOpen } from "lucide-react";
import { cn } from "@/lib/cn";
import { Dropdown, DropdownItem } from "@/components/ui/Dropdown";
import { djangoBaseUrl, docsBaseUrl } from "@/lib/django";
import { SHOW_EMERGENCY_ADMIN } from "@/lib/flags";
import { useMe } from "@/components/bo/me-context";

export default function Topbar({
  sidebarOpen,
  setSidebarOpen,
}: {
  sidebarOpen: boolean;
  setSidebarOpen: (v: boolean) => void;
}) {
  const pathname = usePathname();
  const me = useMe();

  const logoutUrl = `${djangoBaseUrl()}/accounts/logout/`;
  const loginUrl = `${djangoBaseUrl()}/accounts/login/`;
  const adminUrl = `${djangoBaseUrl()}/admin/`;

  const displayName = (me.name?.trim() || me.email?.trim() || "Staff").toString();
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");

  const showEmergencyAdmin = SHOW_EMERGENCY_ADMIN && me.can_emergency_admin;

  return (
    <header className="sticky top-0 z-40 bg-white">
      <div className="h-16 flex items-center justify-between gap-4 px-6">
        {/* Left side: Mobile menu button */}
        <div className="flex items-center">
          <button
            type="button"
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 text-gray-600"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {/* Right side: Search bar + Icons + User dropdown */}
        <div className="flex items-center gap-3">
          {/* Search bar */}
          <div className="w-48 max-w-xs">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                aria-label="Search"
                className="w-full pl-10 pr-4 py-2 bg-gray-100 border-0 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Docs link (Wiki.js) */}
          <a
            href={docsBaseUrl()}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
            title="Docs"
          >
            <BookOpen className="h-5 w-5" />
          </a>

          {/* Message icon */}
          <button className="p-2 rounded-lg hover:bg-gray-100 text-gray-600" aria-label="Messages">
            <MessageSquare className="h-5 w-5" />
          </button>

          {/* Notification icon */}
          <button className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 relative" aria-label="Notifications">
            <Bell className="h-5 w-5" />
          </button>

          {/* User dropdown */}
          <Dropdown
            align="right"
            button={({ toggle }) => (
              <button
                type="button"
                onClick={toggle}
                className="flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-gray-100"
              >
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-teal-500 flex items-center justify-center text-xs font-semibold text-white">
                  {initials || "S"}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-sm font-medium text-gray-900">{displayName}</div>
                  <div className="text-xs text-gray-500">Admin</div>
                </div>
                <svg className="h-4 w-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            )}
          >
            {({ close }) => (
              <>
                <DropdownItem href={loginUrl} onClick={close}>
                  <User className="h-4 w-4 text-gray-400" />
                  Django login
                </DropdownItem>

                {showEmergencyAdmin && (
                  <DropdownItem href={adminUrl} onClick={close}>
                    <Wrench className="h-4 w-4 text-gray-400" />
                    Emergency Admin
                  </DropdownItem>
                )}

                <DropdownItem href={logoutUrl} onClick={close} danger>
                  <LogOut className="h-4 w-4 text-red-500" />
                  Logout
                </DropdownItem>
              </>
            )}
          </Dropdown>
        </div>
      </div>
    </header>
  );
}
