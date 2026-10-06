"use client";

import * as React from "react";
import { cn } from "@/bo/lib/cn";

export type TableDensity = "comfortable" | "compact";

export function DataTable({ children, className, title }: { children: React.ReactNode; className?: string; title?: React.ReactNode }) {
  return (
    <div className={cn("table-card", className)}>
      {title ? <div className="table-head"><div className="t">{title}</div></div> : null}
      <div className="table-scroll">
        <table className="data">{children}</table>
      </div>
    </div>
  );
}

export function THead({ children }: { density?: TableDensity; children: React.ReactNode }) {
  return <thead>{children}</thead>;
}

export function TH({
  className,
  children,
  align = "left",
  style,
}: {
  className?: string;
  children?: React.ReactNode;
  align?: "left" | "right" | "center";
  density?: TableDensity;
  style?: React.CSSProperties;
}) {
  return (
    <th className={cn(align === "right" ? "r" : align === "center" ? "c" : undefined, className)} style={style}>
      {children}
    </th>
  );
}

export function TBody({ children }: { children: React.ReactNode }) {
  return <tbody>{children}</tbody>;
}

export function TR({
  children,
  onClick,
  selected,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  selected?: boolean;
  hoverable?: boolean;
}) {
  return (
    <tr onClick={onClick} className={cn(selected && "sel")}>
      {children}
    </tr>
  );
}

export function TD({
  className,
  children,
  align = "left",
  subtle,
  title,
  numeric,
  colSpan,
  style,
}: {
  density?: TableDensity;
  className?: string;
  children: React.ReactNode;
  align?: "left" | "right" | "center";
  subtle?: boolean;
  title?: string;
  numeric?: boolean;
  colSpan?: number;
  style?: React.CSSProperties;
}) {
  return (
    <td
      title={title}
      colSpan={colSpan}
      style={style}
      className={cn(
        align === "right" ? "r num" : align === "center" ? "c" : undefined,
        subtle && "cell-sub",
        numeric && "num",
        className
      )}
    >
      {children}
    </td>
  );
}
