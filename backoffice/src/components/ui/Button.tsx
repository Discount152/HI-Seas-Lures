import * as React from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "default" | "outline" | "destructive" | "link";
type Size = "sm" | "md";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  /** When true, render the single child element with button styles instead of a button (e.g. for links). */
  asChild?: boolean;
};

const variants: Record<Variant, string> = {
  primary:
    "text-white border border-indigo-600 " +
    "bg-gradient-to-b from-indigo-500 to-teal-500 " +
    "hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2",
  secondary:
    "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2",
  ghost:
    "bg-transparent text-gray-700 hover:bg-gray-100 border border-transparent focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2",
  danger:
    "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2",
  default:
    "bg-white text-gray-900 hover:bg-gray-50 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2",
  outline:
    "bg-transparent text-gray-700 hover:bg-gray-50 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2",
  destructive:
    "bg-red-600 text-white hover:bg-red-700 border border-red-600 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2",
  link:
    "bg-transparent text-indigo-600 hover:underline border-0 p-0 focus:outline-none",
};

const sizes: Record<Size, string> = {
  sm: "px-3 py-1.5 text-xs rounded-lg",
  md: "px-4 py-2 text-sm rounded-lg",
};

const buttonClassName =
  "inline-flex items-center justify-center gap-2 font-medium transition disabled:opacity-60 disabled:cursor-not-allowed";

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", asChild, ...props }, ref) => {
    const combinedClassName = cn(buttonClassName, variants[variant], sizes[size], className);
    if (asChild && React.Children.count(props.children) === 1 && React.isValidElement(props.children)) {
      const child = props.children as React.ReactElement<{ className?: string; ref?: React.Ref<HTMLButtonElement> }>;
      const { children: _omit, ...restProps } = props;
      const childRef = child.props?.ref;
      return React.cloneElement(child, {
        ...restProps,
        className: cn(child.props?.className, combinedClassName),
        ref: (node: HTMLButtonElement | null) => {
          if (typeof ref === "function") ref(node);
          else if (ref) (ref as React.MutableRefObject<HTMLButtonElement | null>).current = node;
          if (childRef) {
            if (typeof childRef === "function") childRef(node);
            else (childRef as React.MutableRefObject<HTMLButtonElement | null>).current = node;
          }
        },
      });
    }
    return (
      <button ref={ref} className={combinedClassName} {...props} />
    );
  },
);
Button.displayName = "Button";
