"use client";

import { useState } from "react";
import Sidebar from "@/components/bo/Sidebar";
import Topbar from "@/components/bo/Topbar";

export default function Shell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-white">
      {/* Fixed Sidebar */}
      <Sidebar open={sidebarOpen} setOpen={setSidebarOpen} collapsed={false} />

      {/* Main content area - offset for fixed sidebar */}
      <div className="lg:ml-64 flex flex-col min-h-screen">
        <Topbar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="flex-1 p-6 bg-white">
          {children}
        </main>
      </div>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black/50" onClick={() => setSidebarOpen(false)} aria-hidden />
      )}
    </div>
  );
}
