"use client";
import * as React from "react";

/**
 * Renders children only after the component has mounted on the client.
 * Uses a single tick (useEffect) instead of arbitrary delays.
 * 
 * Use this to wrap components that use router hooks (usePathname, useRouter)
 * if they're being rendered before the router context is available.
 * 
 * This is a temporary fix - if you need this, investigate why the router
 * context isn't available when the component first renders.
 */
export function ClientOnly({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = React.useState(false);
  
  React.useEffect(() => {
    setMounted(true);
  }, []);
  
  if (!mounted) return null;
  return <>{children}</>;
}
