import type { ReactNode } from "react";
import { cn } from "@/bo/lib/cn";

type Props = {
  label: string;
  value: ReactNode;
  hint?: string;
  warn?: boolean;
  className?: string;
  action?: ReactNode;
};

/** KPI cell for `.kpi-strip`, `.kpi-4`, `.kpi-5`, `.kpi-mini` grids. */
export default function BoKpiMini({ label, value, hint, warn, className, action }: Props) {
  return (
    <div className={cn("kpi-mini", warn && "warn", className)}>
      <div className="l">{label}</div>
      <div className="v">{value}</div>
      {hint ? <div className="d">{hint}</div> : null}
      {action}
    </div>
  );
}
