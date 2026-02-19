"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/api";
import { buttonClasses, Container } from "@/components/ui";

const INPUT =
  "w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200";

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
    } catch (err: any) {
      setError(err.message || "Failed to send reset email");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen surface-wash text-slate-900">
        <Container className="py-12 pb-12">
          <div className="max-w-md mx-auto text-center">
            <h1 className="text-2xl font-semibold text-slate-900 mb-4">Check Your Email</h1>
            <p className="text-slate-500 mb-6">
              If an account exists for {email}, you&apos;ll receive a password reset link shortly.
            </p>
            <Link href="/account/login" className={buttonClasses({ variant: "secondary", size: "md" })}>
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
      <h1 className="text-2xl font-semibold text-slate-900 mb-6 text-center">Reset Password</h1>

      <div className="rounded-[var(--radius-card)] border border-slate-200/70 bg-white p-6 shadow-[var(--shadow-soft)]">
        <p className="text-slate-500 text-sm mb-4">
          Enter your email address and we&apos;ll send you a link to reset your password.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm text-slate-500 mb-2">Email</label>
            <input type="email" id="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="your@email.com" className={INPUT} />
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <button type="submit" disabled={submitting} className={buttonClasses({ variant: "primary", size: "md", className: "w-full" })}>
            {submitting ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <div className="text-xs text-slate-500 mt-4 text-center">
          Remember your password?{" "}
          <Link href="/account/login" className="hover:text-slate-900">Log in</Link>
        </div>
      </div>
        </div>
      </Container>
    </div>
  );
}
