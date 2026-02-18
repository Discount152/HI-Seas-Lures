import { cn } from "@/lib/cn";

const BASE =
  "min-w-0 rounded-full border px-5 py-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-200 focus-visible:ring-offset-2";

const TONE_MAP = {
  light:
    "border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus-visible:border-slate-500 ring-offset-white",
  dark: "border-white/10 bg-black/30 text-white placeholder-white/40 focus-visible:border-white/30 ring-offset-slate-950",
} as const;

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  tone?: keyof typeof TONE_MAP;
};

export default function Input({
  tone = "light",
  className,
  ...props
}: InputProps) {
  return (
    <input
      className={cn(BASE, TONE_MAP[tone], className)}
      {...props}
    />
  );
}
