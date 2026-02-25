"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export type TableDensity = "comfortable" | "compact";

const densityMap: Record<TableDensity, { th: string; td: string }> = {
  comfortable: { th: "px-4 py-3", td: "px-4 py-3" },
  compact: { th: "px-4 py-2", td: "px-4 py-2" },
};

export function DataTable({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("bg-gray-50 rounded-lg border border-gray-200 overflow-hidden", className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">{children}</table>
      </div>
    </div>
  );
}

export function THead({ children }: { density?: TableDensity; children: React.ReactNode }) {
  return (
    <thead className="bg-gray-50 border-b border-gray-200">
      <tr>{children}</tr>
    </thead>
  );
}

export function TH({
  className,
  children,
  align = "left",
  density = "comfortable",
}: {
  className?: string;
  children?: React.ReactNode;
  align?: "left" | "right" | "center";
  density?: TableDensity;
}) {
  const d = densityMap[density];
  return (
    <th
      className={cn(
        "font-medium whitespace-nowrap text-xs text-gray-600 uppercase",
        d.th,
        align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function TBody({ children }: { children: React.ReactNode }) {
  return <tbody className="divide-y divide-gray-200 bg-white">{children}</tbody>;
}

export function TR({
  children,
  onClick,
  selected,
  hoverable = true,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  selected?: boolean;
  hoverable?: boolean;
}) {
  return (
    <tr
      onClick={onClick}
      className={cn("transition", hoverable && "hover:bg-gray-50 cursor-pointer", selected && "bg-indigo-50")}
    >
      {children}
    </tr>
  );
}

export function TD({
  density = "comfortable",
  className,
  children,
  align = "left",
  subtle,
  title,
}: {
  density?: TableDensity;
  className?: string;
  children: React.ReactNode;
  align?: "left" | "right" | "center";
  subtle?: boolean;
  title?: string;
}) {
  const d = densityMap[density];
  return (
    <td
      title={title}
      className={cn(
        d.td,
        "whitespace-nowrap",
        subtle ? "text-gray-500" : "text-gray-900",
        align === "right" ? "text-right" : align === "center" ? "text-center" : "text-left",
        className,
      )}
    >
      {children}
    </td>
  );
}
