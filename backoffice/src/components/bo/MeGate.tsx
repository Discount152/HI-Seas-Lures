"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { getMe, type MeResponse } from "@/lib/me";
import { loginUrl as buildLoginUrl } from "@/lib/urls";
import { useWorkersApi } from "@/lib/api";
import { BO_API_TOKEN_KEY } from "@/hooks/useAuth";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { MeProvider } from "@/components/bo/me-context";
import { Badge } from "@/components/ui/Badge";

type GateState =
  | { kind: "loading" }
  | { kind: "ok"; me: MeResponse }
  | { kind: "unauth" }
  | { kind: "forbidden"; me: MeResponse }
  | { kind: "error"; message: string };

export default function MeGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<GateState>({ kind: "loading" });
  const pathname = usePathname();
  const useWorkers = useWorkersApi();
  const { status: sessionStatus } = useSession();
  const loginUrl = useMemo(
    () => buildLoginUrl(pathname ?? undefined),
    [pathname]
  );
  const waitForSession = useWorkers && sessionStatus === "loading";

  useEffect(() => {
    if (waitForSession) return;
    let alive = true;
    (async () => {
      try {
        const { status, data } = await getMe();
        if (!alive) return;

        if (status === 200 && data?.is_staff) setState({ kind: "ok", me: data });
        else if (status === 401) {
          try {
            localStorage.removeItem(BO_API_TOKEN_KEY);
          } catch {
            // ignore
          }
          setState({ kind: "unauth" });
        }
        else if (status === 403 && data) setState({ kind: "forbidden", me: data });
        else setState({ kind: "error", message: `Unexpected status: ${status}` });
      } catch (e) {
        if (!alive) return;
        setState({ kind: "error", message: e instanceof Error ? e.message : "Unknown error" });
      }
    })();
    return () => {
      alive = false;
    };
  }, [waitForSession]);

  if (state.kind === "ok") {
    return <MeProvider me={state.me}>{children}</MeProvider>;
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-white">
      <div className="w-full max-w-xl">
        <Card>
          <CardHeader>
            <CardTitle>Staff access required</CardTitle>
            <CardDescription>
              Sign in with your staff account to continue.
          </CardDescription>
          </CardHeader>

          <CardContent>
            <div className="flex items-center gap-2">
              {state.kind === "loading" && <Badge tone="accent">Checking session…</Badge>}
              {state.kind === "unauth" && <Badge tone="warn">Not logged in (401)</Badge>}
              {state.kind === "forbidden" && <Badge tone="bad">Not staff (403)</Badge>}
              {state.kind === "error" && <Badge tone="bad">Error</Badge>}
              {state.kind === "error" ? <span className="text-sm text-gray-600">{state.message}</span> : null}
            </div>

            <div className="mt-5 flex flex-col sm:flex-row gap-3">
                <Link href={loginUrl}>
                  <Button variant="primary" className="w-full sm:w-auto">
                    Sign in
                  </Button>
                </Link>
              <Button variant="secondary" onClick={() => window.location.reload()}>
                Refresh
              </Button>
            </div>

            <div className="mt-5 text-xs text-gray-500">
              Need help?{" "}
              <Link
                className="text-indigo-600 underline underline-offset-4"
                href={pathname ? `/login?next=${encodeURIComponent(pathname)}` : "/login"}
              >
                See login page
              </Link>
              .
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
