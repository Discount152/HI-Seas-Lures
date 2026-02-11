"use client";

import { useState } from "react";
import Link from "next/link";
import { djangoMediaUrl } from "@/lib/django";

type Highlight = {
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  href: string;
  buttonLabel: string;
  buttonHref?: string;
  onButtonClick?: () => void;
};

export default function HighlightsRow() {
  const [showModal, setShowModal] = useState(false);

  const highlights: Highlight[] = [
    {
      title: "New Arrivals",
      description: "Fresh pours from the last seven days.",
      image: djangoMediaUrl("/static/store/images/banner-image.png"),
      imageAlt: "Newly released lure assortment",
      href: "/shop/new",
      buttonLabel: "Shop Now",
      buttonHref: "/shop/new",
    },
    {
      title: "Limited Drops",
      description: "One-off colorways and seasonal collabs.",
      image: djangoMediaUrl("/static/store/images/limited-drop-placeholder.png"),
      imageAlt: "Limited edition lure preview",
      href: "/limited",
      buttonLabel: "Sign up for alerts",
      onButtonClick: () => setShowModal(true),
    },
    {
      title: "Best Sellers",
      description: "Top performers from the past two weeks.",
      image: djangoMediaUrl("/static/store/images/banner-image.png"),
      imageAlt: "Top selling lures assortment",
      href: "/shop/best-sellers",
      buttonLabel: "See Top 10",
      buttonHref: "/shop/best-sellers",
    },
  ];

  return (
    <>
      <section className="bg-white">
        <div className="w-full px-6 py-16">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {highlights.map((item) => (
              <HighlightCard
                key={item.title}
                highlight={item}
                onPrimaryAction={item.onButtonClick}
              />
            ))}
          </div>
        </div>
      </section>

      {showModal && (
        <Modal onClose={() => setShowModal(false)}>
          <h3 className="text-xl font-semibold text-slate-900">
            Get limited drop alerts
          </h3>
          <p className="text-sm text-slate-600">
            Leave your details and we&apos;ll notify you as soon as fresh colors
            go live.
          </p>
          <form className="mt-6 space-y-4">
            <div className="space-y-1 text-left">
              <label
                htmlFor="limited-email"
                className="block text-sm font-medium text-slate-700"
              >
                Email
              </label>
              <input
                id="limited-email"
                type="email"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>
            <div className="space-y-1 text-left">
              <label
                htmlFor="limited-phone"
                className="block text-sm font-medium text-slate-700"
              >
                Phone number
              </label>
              <input
                id="limited-phone"
                type="tel"
                className="w-full rounded-lg border border-slate-300 px-4 py-2 text-sm focus:border-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-200"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-full bg-slate-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Save my spot
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

function HighlightCard({
  highlight,
  onPrimaryAction,
}: {
  highlight: Highlight;
  onPrimaryAction?: () => void;
}) {
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-3xl border border-white/40 bg-slate-100 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.45)]">
      <Link href={highlight.href} className="relative block overflow-hidden">
        <img
          src={highlight.image}
          alt={highlight.imageAlt}
          className="h-52 w-full object-cover transition duration-500 hover:scale-105"
          loading="lazy"
        />
      </Link>
      <div className="flex flex-1 flex-col gap-4 px-6 py-6">
        <div className="space-y-2">
          <h3 className="text-lg font-semibold text-slate-900">
            {highlight.title}
          </h3>
          <p className="text-sm text-slate-600">{highlight.description}</p>
        </div>
        <div className="mt-auto">
          {highlight.buttonHref ? (
            <Link
              href={highlight.buttonHref}
              className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
            >
              {highlight.buttonLabel}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onPrimaryAction}
              className="inline-flex w-full items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-slate-400 hover:text-slate-900"
            >
              {highlight.buttonLabel}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

function Modal({
  children,
  onClose,
}: {
  children: React.ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-semibold text-slate-500 hover:text-slate-800"
          >
            Close
          </button>
        </div>
        <div className="space-y-4">{children}</div>
      </div>
    </div>
  );
}
