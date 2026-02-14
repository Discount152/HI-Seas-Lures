import { cn } from "@/lib/cn";

const SIZE_MAP = {
  compact: "py-10",
  dense: "py-16",
  default: "py-[var(--section-padding-y-default,5rem)]",
  feature: "py-28 md:py-28",
} as const;

const TONE_MAP = {
  light: "bg-white text-slate-900",
  dark: "bg-slate-950 text-white",
  darkAlt: "bg-slate-900 text-white",
} as const;

type SectionProps = React.HTMLAttributes<HTMLElement> & {
  tone?: keyof typeof TONE_MAP;
  size?: keyof typeof SIZE_MAP;
};

export default function Section({
  tone = "light",
  size = "default",
  className,
  children,
  ...props
}: SectionProps) {
  return (
    <section
      className={cn(TONE_MAP[tone], SIZE_MAP[size], className)}
      {...props}
    >
      {children}
    </section>
  );
}
