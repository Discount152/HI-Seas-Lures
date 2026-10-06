"use client";

import { useState, type FormEvent } from "react";
import FormattedCopy from "@/components/FormattedCopy";
import { useCopy } from "@/hooks/useCopy";
import { subscribeNewsletter } from "@/lib/api";

export default function Newsletter() {
  const eyebrow = useCopy("home.newsletter.eyebrow", "Drop alerts");
  const heading = useCopy("home.newsletter.heading", "Be first in line when colors drop.");
  const body = useCopy(
    "home.newsletter.body",
    "Limited runs disappear fast. Join the crew for early access, restock alerts, and behind-the-scenes testing sessions."
  );
  const placeholder = useCopy("home.newsletter.placeholder", "Enter your email");
  const button = useCopy("home.newsletter.button", "Subscribe");
  const disclaimer = useCopy("home.newsletter.disclaimer", "No Spam, except in our musubis.");
  const successMessage = useCopy("home.newsletter.success_message", "You're on the list. We'll be in touch.");
  const errorMessage = useCopy("home.newsletter.error_message", "Something went wrong. Try again.");

  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!value) return;
    setStatus("loading");
    setMessage("");
    try {
      await subscribeNewsletter(value);
      setStatus("success");
      setMessage(successMessage);
      setEmail("");
    } catch {
      setStatus("error");
      setMessage(errorMessage);
    }
  }

  return (
    <section className="bg-white">
      <div className="px-6 py-20 text-center space-y-6">
        <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
          {eyebrow}
        </p>
        <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900">
          {heading}
        </h2>
        <FormattedCopy content={body} className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto" />
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={placeholder}
            required
            disabled={status === "loading"}
            className="w-full sm:w-72 rounded-full border border-slate-300 px-5 py-3 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200 disabled:opacity-70"
          />
          <button
            type="submit"
            disabled={status === "loading"}
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-70"
          >
            {status === "loading" ? "…" : button}
          </button>
        </form>
        {message && (
          <p className={status === "success" ? "text-sm text-green-600" : "text-sm text-red-600"}>
            {message}
          </p>
        )}
        <p className="text-xs text-slate-400">
          {disclaimer}
        </p>
      </div>
    </section>
  );
}
