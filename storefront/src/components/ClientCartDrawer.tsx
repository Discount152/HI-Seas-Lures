"use client";

import { useState, useEffect } from "react";
import dynamic from "next/dynamic";

// Dynamically import CartDrawer with SSR disabled to avoid router mounting issues
const CartDrawer = dynamic(() => import("@/components/CartDrawer"), {
  ssr: false,
  loading: () => null,
});

export default function ClientCartDrawer() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Wait for multiple render cycles to ensure router is mounted
    const frame1 = requestAnimationFrame(() => {
      const frame2 = requestAnimationFrame(() => {
        const frame3 = requestAnimationFrame(() => {
          setTimeout(() => {
            setMounted(true);
          }, 100);
        });
      });
    });
    
    return () => {
      cancelAnimationFrame(frame1);
    };
  }, []);

  // Prevent SSR rendering
  if (typeof window === 'undefined') {
    return null;
  }

  if (!mounted) {
    return null;
  }

  return <CartDrawer />;
}
