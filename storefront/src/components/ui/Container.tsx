import { cn } from "@/lib/cn";

type Props = React.HTMLAttributes<HTMLDivElement>;

export default function Container({ className, children, ...props }: Props) {
  return (
    <div
      className={cn(
        "mx-auto max-w-6xl 2xl:max-w-7xl pl-[var(--container-padding-x,1rem)] pr-[var(--container-padding-x,1rem)]",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
