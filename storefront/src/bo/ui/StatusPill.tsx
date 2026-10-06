import { cn } from "@/bo/lib/cn";

export type StatusTone = "neutral" | "success" | "warn" | "danger" | "accent" | "teal";

const toneClass: Record<StatusTone, string> = {
  neutral: "pill neutral",
  success: "pill success",
  warn: "pill warn",
  danger: "pill danger",
  accent: "pill accent",
  teal: "pill teal",
};

export default function StatusPill({
  tone = "neutral",
  children,
  className,
  dot = true,
}: {
  tone?: StatusTone;
  children: React.ReactNode;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span className={cn(toneClass[tone], className)}>
      {dot ? <span className="pd" /> : null}
      {children}
    </span>
  );
}
