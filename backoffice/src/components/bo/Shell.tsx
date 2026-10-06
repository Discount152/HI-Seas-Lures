"use client";

import { useState } from "react";
import Sidebar from "@/components/bo/Sidebar";
import Topbar from "@/components/bo/Topbar";
import { RouterErrorBoundary } from "@/components/bo/RouterErrorBoundary";
import { ClientOnly } from "@/components/ClientOnly";
import { cn } from "@/lib/cn";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app min-h-screen">
      <ClientOnly>
        <RouterErrorBoundary name="Sidebar">
          <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />
        </RouterErrorBoundary>
      </ClientOnly>

      <div className="main">
        <ClientOnly>
          <RouterErrorBoundary name="Topbar">
            <Topbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          </RouterErrorBoundary>
        </ClientOnly>
        <main className="content">
          <RouterErrorBoundary name="Main">{children}</RouterErrorBoundary>
        </main>
      </div>

      <div
        className={cn("drawer-overlay lg:hidden", sidebarOpen && "open")}
        onClick={() => setSidebarOpen(false)}
        aria-hidden
      />
    </div>
  );
}
