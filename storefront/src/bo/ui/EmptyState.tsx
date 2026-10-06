import { cn } from "@/bo/lib/cn";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("card text-center", className)} style={{ padding: "32px 24px" }}>
      {Icon ? <Icon className="mx-auto mb-3 h-10 w-10 text-[var(--muted-2)]" /> : null}
      <h3 style={{ fontSize: 15, fontWeight: 600, color: "var(--text)" }}>{title}</h3>
      {description ? <p style={{ marginTop: 8, fontSize: 13, color: "var(--muted)" }}>{description}</p> : null}
      {action ? <div style={{ marginTop: 16 }}>{action}</div> : null}
    </div>
  );
}
