import * as React from "react";
import { cn } from "@/lib/cn";

export function Card(props: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        "bg-gray-50 rounded-lg border border-gray-200 shadow-sm relative overflow-visible",
        props.className
      )}
    />
  );
}

export function CardHeader(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("px-5 pt-5", props.className)} />;
}

export function CardTitle(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("text-sm font-semibold text-gray-900", props.className)} />;
}

export function CardDescription(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("mt-1 text-xs text-gray-500", props.className)} />;
}

export function CardContent(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("px-5 pb-5", props.className)} />;
}
