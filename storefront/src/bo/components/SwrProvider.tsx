"use client";

import { SWRConfig } from "swr";
import { swrConfig } from "@/bo/lib/swr-config";

export function SwrProvider({ children }: { children: React.ReactNode }) {
  return <SWRConfig value={swrConfig}>{children}</SWRConfig>;
}
