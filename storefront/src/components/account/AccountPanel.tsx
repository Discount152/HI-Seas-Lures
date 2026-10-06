import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type Props = {
  id?: string;
  title: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
};

export default function AccountPanel({ id, title, action, className, children }: Props) {
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-28 rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]",
        className
      )}
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold tracking-tight text-slate-900">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
