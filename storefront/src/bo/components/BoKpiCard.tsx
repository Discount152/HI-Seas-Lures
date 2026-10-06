import type { ReactNode } from "react";
import { cn } from "@/bo/lib/cn";

type Props = {
  className?: string;
  title: string;
  subtitle?: string;
  chip?: ReactNode;
  headAction?: ReactNode;
  children: ReactNode;
};

/** Dashboard KPI card — matches Open Design `section.card` markup. */
export function BoKpiCard({ className, title, subtitle, chip, headAction, children }: Props) {
  return (
    <section className={cn("card", className)}>
      <div className="card-head">
        <div>
          <div className="card-title">{title}</div>
          {subtitle ? <div className="card-sub">{subtitle}</div> : null}
        </div>
        {chip ?? headAction}
      </div>
      {children}
    </section>
  );
}

export function DeltaUp({ children }: { children: React.ReactNode }) {
  return (
    <span className="delta up">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M7 17 17 7M9 7h8v8" />
      </svg>
      {children}
    </span>
  );
}

export function DeltaDown({ children }: { children: React.ReactNode }) {
  return (
    <span className="delta down">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M7 7 17 17M17 9v8H9" />
      </svg>
      {children}
    </span>
  );
}

export function ChipIcon({ tint, children }: { tint: "teal" | "indigo" | "amber"; children: React.ReactNode }) {
  return <div className={cn("chip-icon", tint === "teal" && "ci-teal", tint === "indigo" && "ci-indigo", tint === "amber" && "ci-amber")}>{children}</div>;
}
