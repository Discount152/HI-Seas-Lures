import * as React from "react";
import { cn } from "@/bo/lib/cn";

export function Card(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("card", props.className)} />;
}

export function CardHeader(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("card-head", props.className)} />;
}

export function CardTitle(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("card-title", props.className)} />;
}

export function CardDescription(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn("card-sub", props.className)} />;
}

export function CardContent(props: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={cn(props.className)} />;
}
