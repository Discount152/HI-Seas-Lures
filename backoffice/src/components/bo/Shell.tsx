"use client";

import { useState } from "react";
import Sidebar from "@/components/bo/Sidebar";
import Topbar from "@/components/bo/Topbar";
import { RouterErrorBoundary } from "@/components/bo/RouterErrorBoundary";
import { ClientOnly } from "@/components/ClientOnly";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white">
      <ClientOnly>
        <RouterErrorBoundary name="Sidebar">
          <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} collapsed={false} />
        </RouterErrorBoundary>
      </ClientOnly>

      <div className="lg:ml-64 flex flex-col min-h-screen">
        <ClientOnly>
          <RouterErrorBoundary name="Topbar">
            <Topbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          </RouterErrorBoundary>
        </ClientOnly>
        <main className="flex-1 p-6 bg-white">
          <RouterErrorBoundary name="Main">
            {children}
          </RouterErrorBoundary>
        </main>
      </div>

      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/50" onClick={() => setSidebarOpen(false)} aria-hidden />
      )}
    </div>
  );
}
