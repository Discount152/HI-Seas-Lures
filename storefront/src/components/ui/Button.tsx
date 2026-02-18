import { cn } from "@/lib/cn";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60";

const SIZE_MAP = {
  sm: "px-4 py-2 text-xs",
  md: "px-6 py-3 text-sm",
  mdTight: "px-5 py-2.5 text-sm",
} as const;

const VARIANT_MAP = {
  primary:
    "bg-slate-900 text-white hover:bg-slate-800 ring-offset-white",
  primaryInvert:
    "bg-white text-slate-900 hover:bg-white/90 ring-offset-slate-950",
  secondary:
    "border border-slate-300 bg-transparent text-slate-700 hover:border-slate-400 hover:text-slate-900 ring-offset-white",
  secondaryInvert:
    "border-2 border-white bg-transparent text-white hover:bg-white/10 ring-offset-slate-950",
  ghost:
    "bg-slate-900/5 text-slate-900 hover:bg-slate-900/10 ring-offset-white",
} as const;

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof VARIANT_MAP;
  size?: keyof typeof SIZE_MAP;
};

export default function Button({
  variant = "primary",
  size = "md",
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(
        BASE,
        SIZE_MAP[size],
        VARIANT_MAP[variant],
        className
      )}
      {...props}
    />
  );
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: keyof typeof VARIANT_MAP;
  size?: keyof typeof SIZE_MAP;
  className?: string;
} = {}) {
  return cn(BASE, SIZE_MAP[size], VARIANT_MAP[variant], className);
}
