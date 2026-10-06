import { cn } from "@/bo/lib/cn";

export function Badge({
  className,
  tone = "neutral",
  children,
  dot = true,
}: {
  className?: string;
  tone?: "neutral" | "good" | "warn" | "bad" | "accent" | "teal";
  children: React.ReactNode;
  dot?: boolean;
}) {
  const tones: Record<string, string> = {
    neutral: "pill neutral",
    good: "pill success",
    warn: "pill warn",
    bad: "pill danger",
    accent: "pill accent",
    teal: "pill teal",
  };

  return (
    <span className={cn(tones[tone], className)}>
      {dot ? <span className="pd" /> : null}
      {children}
    </span>
  );
}
