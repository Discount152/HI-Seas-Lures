import Link from "next/link";
import Image from "next/image";
import { buttonClasses } from "@/components/ui";

export default function Hero() {
  return (
    <section className="relative isolate overflow-hidden text-white">
      <div className="absolute inset-0">
        <Image
          src="/images/hero-banner.png"
          alt="Anglers exploring the reef while bait fish swim past"
          fill
          className="object-cover"
          sizes="100vw"
          priority
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/35 to-black/80" />

      <div className="relative w-full pt-24 md:pt-36 pb-48 md:pb-72 flex flex-col items-center text-center gap-8 px-4 sm:px-6">
        <div className="max-w-3xl space-y-6 mt-24 md:mt-36">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold leading-tight">
            Command the depths with relentless action.
          </h1>
          <p className="text-base sm:text-lg text-white/80">
            Tournament-grade soft plastics engineered to trigger strikes in
            pressured water. Designed in Hawai&apos;i.
          </p>
        </div>

        <div className="flex flex-col items-center gap-4 mt-6 md:mt-10">
          <Link
            href="/shop"
            className={buttonClasses({ variant: "primaryInvert", size: "md" })}
          >
            Shop Lures
          </Link>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/builder"
              className={buttonClasses({ variant: "secondaryInvert", size: "md" })}
            >
              Start the Builder
            </Link>
            <Link
              href="/limited"
              className={buttonClasses({ variant: "secondaryInvert", size: "md" })}
            >
              Explore Limited Drops
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
