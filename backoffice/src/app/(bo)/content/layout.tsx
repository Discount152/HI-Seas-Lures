"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import PageHeader from "@/components/bo/PageHeader";
import { cn } from "@/lib/cn";
import { storefrontBaseUrl } from "@/lib/urls";
import { ExternalLink } from "lucide-react";

const TABS = [
  { href: "/content/copy", label: "Copy & Images" },
  { href: "/content/stories", label: "Stories" },
] as const;

export default function ContentLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const storefrontUrl = storefrontBaseUrl();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Content"
        subtitle="Storefront copy, site images, and Stories page"
        right={
          <a
            href={storefrontUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-indigo-600 hover:text-indigo-700"
          >
            View storefront <ExternalLink className="h-4 w-4" />
          </a>
        }
      />
      <nav className="flex gap-1 border-b border-gray-200">
        {TABS.map(({ href, label }) => {
          const isActive = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "px-4 py-2 text-sm font-medium rounded-t-lg -mb-px flex items-center gap-2 transition",
                isActive
                  ? "bg-white border border-b-0 border-gray-200 text-gray-900"
                  : "text-gray-600 hover:text-gray-900"
              )}
            >
              {label}
            </Link>
          );
        })}
      </nav>
      {children}
    </div>
  );
}
