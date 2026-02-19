import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";

/** Spacing between text/image rows */
const ROW_GAP = "gap-6 md:gap-8";
const ROW_SPACING = "mb-10 md:mb-14 last:mb-0";

export default function AboutPage() {
  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title="About Us"
        subtitle="Hawaiian design, global success"
        imageSrc="/images/about-hero.png"
        imageClassName="object-[center_35%]"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        {/* Row 1: 2/3 text left, 1/3 image right */}
        <section
            className={`grid grid-cols-1 md:grid-cols-3 ${ROW_GAP} ${ROW_SPACING}`}
          >
            <div className="md:col-span-2 flex flex-col justify-center">
              <p className="text-slate-600 leading-relaxed">
                We design soft plastic baits for Benelux waters—perch, zander,
                pike. Our shapes and colors are developed in Hawaiʻi and proven
                where it matters: in pressured cold water.
              </p>
            </div>
            <div className="md:col-span-1 flex items-center justify-center md:justify-end">
              <div className="w-full aspect-[4/5] max-w-sm rounded-lg overflow-hidden bg-slate-100">
                {/* Replace with your image: <Image src="..." alt="..." fill className="object-cover" /> */}
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                  Image
                </div>
              </div>
            </div>
          </section>

          {/* Row 2: 1/3 image left, 2/3 text right — order on mobile: text first */}
          <section
            className={`grid grid-cols-1 md:grid-cols-3 ${ROW_GAP} ${ROW_SPACING}`}
          >
            <div className="md:col-span-1 order-2 md:order-1 flex items-center justify-center md:justify-start">
              <div className="w-full aspect-[4/5] max-w-sm rounded-lg overflow-hidden bg-slate-100">
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                  Image
                </div>
              </div>
            </div>
            <div className="md:col-span-2 order-1 md:order-2 flex flex-col justify-center">
              <p className="text-slate-600 leading-relaxed">
                Premium colors, fast shipping, no fuss. We focus on what
                anglers need: lures that trigger strikes and stand up to
                toothy predators, with a look that stands out in the box.
              </p>
            </div>
          </section>

          {/* Row 3: 2/3 text left, 1/3 image right */}
          <section
            className={`grid grid-cols-1 md:grid-cols-3 ${ROW_GAP} ${ROW_SPACING}`}
          >
            <div className="md:col-span-2 flex flex-col justify-center">
              <p className="text-slate-600 leading-relaxed">
                Whether you’re after perch on the canal or pike on the lake,
                we’re here to help you command the depths with relentless
                action. Designed in Hawaiʻi. Built for your waters.
              </p>
            </div>
            <div className="md:col-span-1 flex items-center justify-center md:justify-end">
              <div className="w-full aspect-[4/5] max-w-sm rounded-lg overflow-hidden bg-slate-100">
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">
                  Image
                </div>
              </div>
            </div>
          </section>
      </Container>
    </div>
  );
}
