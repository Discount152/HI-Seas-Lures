"use client";

import BoSubnav from "@/bo/components/BoSubnav";
import PageHeader from "@/bo/components/PageHeader";
import { storefrontBaseUrl } from "@/bo/lib/urls";
import { ExternalLink, Info } from "lucide-react";

const TABS = [
  { href: "/bo/content/copy", label: "Copy & Images" },
  { href: "/bo/content/stories", label: "Stories" },
] as const;

export default function ContentLayout({ children }: { children: React.ReactNode }) {
  const storefrontUrl = storefrontBaseUrl();

  return (
    <>
      <PageHeader
        title="Content"
        subtitle="Storefront copy, site images, and the Stories page · sample data"
        right={
          <a className="btn btn-ghost btn-sm" href={storefrontUrl} target="_blank" rel="noopener noreferrer">
            <ExternalLink strokeWidth={1.9} />
            View storefront
          </a>
        }
      />
      <BoSubnav tabs={[...TABS]} />
      {children}
      <div className="footnote">
        <Info strokeWidth={1.9} />
        Content uses in-page tabs (Copy &amp; Images / Stories); area chips switch which storefront section you edit ·
        sample data
      </div>
    </>
  );
}
