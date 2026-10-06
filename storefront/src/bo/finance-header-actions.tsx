"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";

type FinanceHeaderActionsContextValue = {
  setActions: (actions: ReactNode) => void;
};

export const FinanceHeaderActionsContext = createContext<FinanceHeaderActionsContextValue | null>(null);

/** Inject tab-specific actions into the shared Finance page header. */
export function useFinanceHeaderActions(actions: ReactNode) {
  const ctx = useContext(FinanceHeaderActionsContext);
  useEffect(() => {
    ctx?.setActions(actions);
    return () => ctx?.setActions(null);
  }, [ctx, actions]);
}
