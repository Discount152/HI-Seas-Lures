import { cn } from "@/lib/cn";

const TONE_MAP = {
  light: "border-slate-200/70 bg-white",
  soft: "border-slate-200/70 bg-slate-50",
  darkGlass:
    "border-white/10 bg-[rgba(15,22,35,0.88)] text-white",
} as const;

const SHADOW_MAP = {
  none: "",
  soft: "shadow-[var(--shadow-soft)]",
  float: "shadow-[var(--shadow-float)]",
} as const;

type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  tone?: keyof typeof TONE_MAP;
  shadow?: keyof typeof SHADOW_MAP;
  hoverLift?: boolean;
};

export default function Card({
  tone = "light",
  shadow = "none",
  hoverLift = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border",
        TONE_MAP[tone],
        SHADOW_MAP[shadow],
        hoverLift &&
          "transition-transform duration-200 hover:-translate-y-1",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
