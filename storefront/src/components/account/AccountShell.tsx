"use client";

import type { ReactNode } from "react";
import AccountHero from "@/components/account/AccountHero";
import AccountSidebar from "@/components/account/AccountSidebar";
import { Container } from "@/components/ui";
import type { ProfileData } from "@/lib/api";
import type { AccountNavKey } from "@/components/account/utils";

type Props = {
  active: AccountNavKey;
  profile: ProfileData | null;
  email?: string | null;
  loading?: boolean;
  counts?: Partial<Record<"orders" | "wishlist" | "subscriptions", number>>;
  blockTitle?: string;
  blockSubtitle?: string;
  children: ReactNode;
};

export default function AccountShell({
  active,
  profile,
  email,
  loading,
  counts,
  blockTitle,
  blockSubtitle,
  children,
}: Props) {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <AccountHero profile={profile} />

      <div className="pb-14">
        <Container className="-mt-[72px] relative z-10">
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[270px_1fr] lg:gap-8">
            <AccountSidebar active={active} profile={profile} email={email} counts={counts} />

            <div className="min-w-0 flex flex-col gap-7 lg:pt-[100px]">
              {blockTitle ? (
                <div className="mb-1">
                  <p className="text-[11.5px] font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Account
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 sm:text-[27px]">
                    {blockTitle}
                  </h2>
                  {blockSubtitle ? (
                    <p className="mt-1 text-sm text-slate-500">{blockSubtitle}</p>
                  ) : null}
                </div>
              ) : null}

              {loading ? (
                <div className="flex min-h-[40vh] flex-col items-center justify-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-slate-900" />
                  <p className="mt-3 text-sm text-slate-600">Loading…</p>
                </div>
              ) : (
                children
              )}
            </div>
          </div>
        </Container>
      </div>
    </div>
  );
}
