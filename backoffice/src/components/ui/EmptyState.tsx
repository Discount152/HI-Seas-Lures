"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export type EmptyStateProps = {
  /** Optional icon (e.g. lucide-react icon component) */
  icon?: React.ComponentType<{ className?: string }>;
  /** Main message */
  title: string;
  /** Optional secondary text */
  description?: string;
  /** Optional action (button or link) */
  action?: React.ReactNode;
  className?: string;
};

export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-12 px-4 text-center",
        className
      )}
      role="status"
      aria-label={title}
    >
      {Icon != null && (
        <div className="rounded-full bg-gray-100 p-3 text-gray-400 mb-3">
          <Icon className="h-8 w-8" />
        </div>
      )}
      <p className="text-sm font-medium text-gray-900">{title}</p>
      {description != null && <p className="mt-1 text-sm text-gray-500 max-w-sm">{description}</p>}
      {action != null && <div className="mt-4">{action}</div>}
    </div>
  );
}
