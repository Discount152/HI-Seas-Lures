"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

export function NavbarUserMenu() {
  const { user, isAuthenticated, login, logout } = useAuth();
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userRef.current && !userRef.current.contains(e.target as Node))
        setUserOpen(false);
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  function resetForm() {
    setEmail("");
    setPassword("");
    setError("");
    setSubmitting(false);
  }

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await login(email, password);
      resetForm();
      setUserOpen(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Invalid email or password";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative" ref={userRef}>
      <button
        onClick={(e) => {
          e.stopPropagation();
          if (!userOpen) resetForm();
          setUserOpen(!userOpen);
        }}
        className="p-3 hover:opacity-80"
        title="Account"
        aria-label="Account"
      >
        <User size={24} />
      </button>
      {userOpen && (
        <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl bg-slate-900 border border-white/10 p-4 z-[100]">
          {isAuthenticated ? (
            <>
              <p className="text-xs text-white/60 mb-3">
                Signed in as{" "}
                <span className="text-white">{user?.email}</span>
              </p>
              <Link
                href="/account/profile"
                className="block w-full text-center py-3 border border-white/10 rounded mb-2 hover:bg-white/10"
                onClick={() => setUserOpen(false)}
              >
                My Profile
              </Link>
              <Link
                href="/account/wishlist"
                className="block w-full text-center py-3 border border-white/10 rounded mb-2 hover:bg-white/10"
                onClick={() => setUserOpen(false)}
              >
                Wishlist
              </Link>
              <Link
                href="/account/returns"
                className="block w-full text-center py-3 border border-white/10 rounded mb-2 hover:bg-white/10"
                onClick={() => setUserOpen(false)}
              >
                Returns
              </Link>
              <Link
                href="/account/subscriptions"
                className="block w-full text-center py-3 border border-white/10 rounded mb-2 hover:bg-white/10"
                onClick={() => setUserOpen(false)}
              >
                Subscriptions
              </Link>
              <button
                onClick={async () => {
                  await logout();
                  setUserOpen(false);
                }}
                className="w-full py-3 border border-white/10 rounded hover:bg-white/10"
              >
                Log out
              </button>
            </>
          ) : (
            <div className="space-y-3">
              <form onSubmit={handleLogin} className="space-y-3">
                <div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    placeholder="Email"
                    autoComplete="email"
                    className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30"
                  />
                </div>
                <div>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    placeholder="Password"
                    autoComplete="current-password"
                    className="w-full rounded-md border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-white placeholder-white/40 focus:outline-none focus:ring-2 focus:ring-white/30"
                  />
                </div>
                {error && (
                  <p className="text-xs text-red-400">{error}</p>
                )}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-white/90 disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {submitting ? "Logging in\u2026" : "Log in"}
                </button>
              </form>
              <div className="flex justify-between text-xs text-white/60">
                <Link
                  href="/account/signup"
                  className="hover:text-white"
                  onClick={() => setUserOpen(false)}
                >
                  Create account
                </Link>
                <Link
                  href="/account/password-reset"
                  className="hover:text-white"
                  onClick={() => setUserOpen(false)}
                >
                  Forgot password?
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
