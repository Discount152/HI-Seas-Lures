"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/api";
import { Container } from "@/components/ui";

export default function PasswordResetPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await requestPasswordReset(email);
      setSubmitted(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to send reset email");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-12 pb-12">
          <div className="max-w-md mx-auto text-center">
            <h1 className="text-2xl font-semibold mb-4">Check Your Email</h1>
            <p className="text-slate-600 mb-6">
              If an account exists for {email}, you&apos;ll receive a password reset link shortly.
            </p>
            <Link href="/account/login" className="inline-block px-6 py-3 rounded font-medium border border-slate-200/70 hover:bg-slate-100 text-slate-900">
              Back to Login
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <Container className="py-12 pb-12">
        <div className="max-w-md mx-auto">
          <h1 className="text-2xl font-semibold mb-6 text-center">Reset Password</h1>

          <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
            <p className="text-slate-600 text-sm mb-4">
              Enter your email address and we&apos;ll send you a link to reset your password.
            </p>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm text-slate-600 mb-2">Email</label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="your@email.com"
                  className="w-full rounded-md border border-slate-200/70 bg-white px-4 py-3 text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
                />
              </div>

              {error && <p className="text-red-600 text-sm">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded font-medium disabled:opacity-50 bg-slate-900 text-white hover:bg-slate-800"
              >
                {submitting ? "Sending..." : "Send Reset Link"}
              </button>
            </form>

            <div className="text-xs text-slate-600 mt-4 text-center">
              Remember your password?{" "}
              <Link href="/account/login" className="hover:text-slate-900">Log in</Link>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
}
