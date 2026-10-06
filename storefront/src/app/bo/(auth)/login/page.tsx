"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Waves } from "lucide-react";
import { useAuth } from "@/bo/hooks/useAuth";
import { Button } from "@/bo/ui/Button";
import EmergencyAdminLink from "@/bo/components/EmergencyAdminLink";

function safeNextPath(raw: string | null): string {
  if (!raw) return "/bo/dashboard";
  const trimmed = raw.trim();
  if (!trimmed.startsWith("/bo") || trimmed.startsWith("//") || trimmed.includes(":")) return "/bo/dashboard";
  return trimmed;
}

function WorkersLoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeNextPath(searchParams.get("next"));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email, password);
      router.push(nextPath);
      router.refresh();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      setError(
        message === "Configuration"
          ? "Cannot reach the API. Start it first: cd packages/api && pnpm dev"
          : message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="dfield">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>
      <div className="dfield">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
      </div>
      {error ? <p style={{ color: "var(--danger)", fontSize: 13 }}>{error}</p> : null}
      <Button type="submit" variant="primary" className="w-full" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}

function LoginContent() {
  return (
    <main className="app min-h-screen flex items-center justify-center p-6">
      <div className="card form-narrow w-full max-w-md">
        <div className="card-head">
          <div>
            <div className="brand" style={{ border: 0, padding: 0, height: "auto", marginBottom: 12 }}>
              <div className="brand-mark">
                <Waves width={17} height={17} strokeWidth={2.1} />
              </div>
              <div>
                <div className="brand-name">HI Seas Lures</div>
                <div className="brand-sub">Back Office</div>
              </div>
            </div>
            <div className="card-title" style={{ fontSize: 18, color: "var(--text)" }}>
              Staff sign in
            </div>
            <p className="form-note">Sign in with your staff account.</p>
          </div>
        </div>
        <WorkersLoginForm />
        <div style={{ marginTop: 16 }}>
          <EmergencyAdminLink />
        </div>
        <Link href="/" className="backlink">
          ← Back to storefront
        </Link>
      </div>
    </main>
  );
}

export default function BoLoginPage() {
  return (
    <Suspense fallback={<main className="app min-h-screen grid place-items-center">Loading…</main>}>
      <LoginContent />
    </Suspense>
  );
}
