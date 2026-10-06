"use client";

import { useState } from "react";
import Sidebar from "@/bo/components/Sidebar";
import Topbar from "@/bo/components/Topbar";
import { RouterErrorBoundary } from "@/bo/components/RouterErrorBoundary";
import { cn } from "@/bo/lib/cn";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="app min-h-screen">
      <RouterErrorBoundary name="Sidebar">
        <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} />
      </RouterErrorBoundary>

      <div className="main">
        <RouterErrorBoundary name="Topbar">
          <Topbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        </RouterErrorBoundary>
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
