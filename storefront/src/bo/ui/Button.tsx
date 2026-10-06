import * as React from "react";
import { cn } from "@/bo/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "default" | "outline" | "destructive" | "link";
type Size = "sm" | "md";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
};

const variantClass: Record<Variant, string> = {
  primary: "btn btn-primary",
  secondary: "btn btn-ghost",
  ghost: "btn btn-ghost",
  danger: "btn btn-ghost",
  default: "btn btn-ghost",
  outline: "btn btn-ghost",
  destructive: "btn btn-ghost",
  link: "link-mono",
};

const sizeClass: Record<Size, string> = {
  sm: "btn-sm",
  md: "",
};

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "secondary", size = "md", asChild, ...props }, ref) => {
    const combinedClassName = cn(variantClass[variant], sizeClass[size], className);
    if (asChild && React.Children.count(props.children) === 1 && React.isValidElement(props.children)) {
      const child = props.children as React.ReactElement<{ className?: string; ref?: React.Ref<HTMLButtonElement> }>;
      const { children: _childrenOmitted, ...restProps } = props;
      void _childrenOmitted;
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
    return <button ref={ref} className={combinedClassName} {...props} />;
  }
);
Button.displayName = "Button";
