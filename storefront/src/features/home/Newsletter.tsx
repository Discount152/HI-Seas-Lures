"use client";

import { useCopy } from "@/hooks/useCopy";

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

  return (
    <section className="bg-white">
      <div className="px-6 py-20 text-center space-y-6">
        <p className="text-xs uppercase tracking-[0.4em] text-slate-500">
          {eyebrow}
        </p>
        <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900">
          {heading}
        </h2>
        <p className="text-slate-600 text-sm sm:text-base max-w-2xl mx-auto">
          {body}
        </p>
        <form className="flex flex-col sm:flex-row gap-3 justify-center pt-4">
          <input
            type="email"
            placeholder={placeholder}
            required
            className="w-full sm:w-72 rounded-full border border-slate-300 px-5 py-3 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {button}
          </button>
        </form>
        <p className="text-xs text-slate-400">
          {disclaimer}
        </p>
      </div>
    </section>
  );
}
