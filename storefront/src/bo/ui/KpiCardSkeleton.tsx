import { cn } from "@/bo/lib/cn";

type Props = { className?: string };

export default function KpiCardSkeleton({ className }: Props) {
  return (
    <section className={cn("card animate-pulse", className)} style={{ minHeight: 128 }}>
      <div className="card-head">
        <div>
          <div className="card-title">&nbsp;</div>
          <div className="card-sub">&nbsp;</div>
        </div>
      </div>
      <div className="kpi-value" style={{ opacity: 0.25 }}>
        &nbsp;
      </div>
    </section>
  );
}
