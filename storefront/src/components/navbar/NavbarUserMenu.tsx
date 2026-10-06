"use client";

import { useState, useRef, useEffect, type FormEvent } from "react";
import Link from "next/link";
import { User } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useCopy } from "@/hooks/useCopy";
import {
  chromeInput,
  chromeLinkRow,
  chromeMutedText,
  chromePanel,
  chromePrimaryBtn,
  chromeQuietLink,
  chromeTrigger,
} from "./chrome-styles";

export function NavbarUserMenu() {
  const { user, isAuthenticated, login, logout } = useAuth();
  const [userOpen, setUserOpen] = useState(false);
  const userRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navProfile = useCopy("nav.my_profile", "My Profile");
  const navWishlist = useCopy("nav.wishlist", "Wishlist");
  const navLogOut = useCopy("nav.log_out", "Log out");
  const navSignedInAs = useCopy("nav.signed_in_as", "Signed in as");
  const navCreateAccount = useCopy("nav.create_account", "Create account");
  const navForgotPassword = useCopy("nav.forgot_password", "Forgot password?");
  const navLoggingIn = useCopy("nav.logging_in", "Logging in...");
  const navLogIn = useCopy("nav.log_in", "Log in");

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserOpen(false);
      }
    }
    document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, []);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape" && userOpen) {
        setUserOpen(false);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [userOpen]);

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
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          if (!userOpen) resetForm();
          setUserOpen((open) => !open);
        }}
        className={chromeTrigger}
        title="Account"
        aria-label="Account"
        aria-expanded={userOpen}
        aria-haspopup="menu"
      >
        <User size={24} aria-hidden />
      </button>
      {userOpen && (
        <div
          className={`absolute right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-sm p-4 z-[130] ${chromePanel}`}
          role="menu"
        >
          {isAuthenticated ? (
            <>
              <p className={`text-xs mb-3 ${chromeMutedText}`}>
                {navSignedInAs}{" "}
                <span className="text-[#211b15]">{user?.email}</span>
              </p>
              <Link
                href="/account/profile"
                className={`${chromeLinkRow} mb-2`}
                onClick={() => setUserOpen(false)}
                role="menuitem"
              >
                {navProfile}
              </Link>
              <Link
                href="/account/wishlist"
                className={`${chromeLinkRow} mb-2`}
                onClick={() => setUserOpen(false)}
                role="menuitem"
              >
                {navWishlist}
              </Link>
              <Link
                href="/account/returns"
                className={`${chromeLinkRow} mb-2`}
                onClick={() => setUserOpen(false)}
                role="menuitem"
              >
                Returns
              </Link>
              <Link
                href="/account/subscriptions"
                className={`${chromeLinkRow} mb-2`}
                onClick={() => setUserOpen(false)}
                role="menuitem"
              >
                Subscriptions
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  setUserOpen(false);
                }}
                className={chromeLinkRow}
                role="menuitem"
              >
                {navLogOut}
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
                    className={chromeInput}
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
                    className={chromeInput}
                  />
                </div>
                {error && <p className="text-xs text-[#8b3a32]">{error}</p>}
                <button type="submit" disabled={submitting} className={chromePrimaryBtn}>
                  {submitting ? navLoggingIn : navLogIn}
                </button>
              </form>
              <div className="flex justify-between">
                <Link
                  href="/account/signup"
                  className={chromeQuietLink}
                  onClick={() => setUserOpen(false)}
                >
                  {navCreateAccount}
                </Link>
                <Link
                  href="/account/password-reset"
                  className={chromeQuietLink}
                  onClick={() => setUserOpen(false)}
                >
                  {navForgotPassword}
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
