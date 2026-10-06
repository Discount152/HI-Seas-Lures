"use client";

import * as React from "react";
import type { MeResponse } from "@/bo/lib/me";

const MeContext = React.createContext<MeResponse | null>(null);

export function MeProvider({ me, children }: { me: MeResponse; children: React.ReactNode }) {
  return <MeContext.Provider value={me}>{children}</MeContext.Provider>;
}

export function useMe(): MeResponse {
  const ctx = React.useContext(MeContext);
  if (!ctx) throw new Error("useMe must be used within MeProvider");
  return ctx;
}
