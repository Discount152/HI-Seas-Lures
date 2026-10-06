"use client";

import PageHeroBand from "@/components/layout/PageHeroBand";
import { Container } from "@/components/ui";
import { useSiteImages } from "@/contexts/SiteImagesContext";
import FormattedCopy from "@/components/FormattedCopy";
import { useCopy } from "@/hooks/useCopy";

const ROW_GAP = "gap-6 md:gap-8";
const ROW_SPACING = "mb-10 md:mb-14 last:mb-0";

export default function AboutPage() {
  const { getSiteImageUrl, getSiteImageObjectPosition } = useSiteImages();
  const heroTitle = useCopy("about.hero.title", "About Us");
  const heroSubtitle = useCopy("about.hero.subtitle", "Hawaiian design, global success");
  const title1 = useCopy("about.section_1.title", "Designed for your waters");
  const title2 = useCopy("about.section_2.title", "What we deliver");
  const title3 = useCopy("about.section_3.title", "Built for anglers");
  const body1 = useCopy(
    "about.section_1.body",
    "We design soft plastic baits for Benelux waters—perch, zander, pike. Our shapes and colors are developed in Hawaiʻi and proven where it matters: in pressured cold water."
  );
  const body2 = useCopy(
    "about.section_2.body",
    "Premium colors, fast shipping, no fuss. We focus on what anglers need: lures that trigger strikes and stand up to toothy predators, with a look that stands out in the box."
  );
  const body3 = useCopy(
    "about.section_3.body",
    "Whether you're after perch on the canal or pike on the lake, we're here to help you command the depths with relentless action. Designed in Hawaiʻi. Built for your waters."
  );
  const about1 = getSiteImageUrl("about_content_1");
  const about2 = getSiteImageUrl("about_content_2");
  const about3 = getSiteImageUrl("about_content_3");
  const pos1 = getSiteImageObjectPosition("about_content_1");
  const pos2 = getSiteImageObjectPosition("about_content_2");
  const pos3 = getSiteImageObjectPosition("about_content_3");

  return (
    <div className="min-h-screen surface-wash text-slate-900">
      <PageHeroBand
        title={heroTitle}
        subtitle={heroSubtitle}
        slot="about_hero"
      />

      <Container className="mt-8 md:mt-12 pb-12">
        <section className={`grid grid-cols-1 md:grid-cols-3 ${ROW_GAP} ${ROW_SPACING}`}>
          <div className="md:col-span-2 flex flex-col justify-center">
            <h2 className="text-xl font-semibold text-slate-900 mb-2">{title1}</h2>
            <FormattedCopy content={body1} className="text-slate-600 leading-relaxed" />
          </div>
          <div className="md:col-span-1 flex items-center justify-center md:justify-end">
            <div className="w-full aspect-[4/5] max-w-sm rounded-lg overflow-hidden bg-slate-100">
              {about1 ? (
                <img src={about1} alt="" className="w-full h-full object-cover" style={{ objectPosition: pos1 }} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">Image 1</div>
              )}
            </div>
          </div>
        </section>

        <section className={`grid grid-cols-1 md:grid-cols-3 ${ROW_GAP} ${ROW_SPACING}`}>
          <div className="md:col-span-1 order-2 md:order-1 flex items-center justify-center md:justify-start">
            <div className="w-full aspect-[4/5] max-w-sm rounded-lg overflow-hidden bg-slate-100">
              {about2 ? (
                <img src={about2} alt="" className="w-full h-full object-cover" style={{ objectPosition: pos2 }} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">Image 2</div>
              )}
            </div>
          </div>
          <div className="md:col-span-2 order-1 md:order-2 flex flex-col justify-center">
            <h2 className="text-xl font-semibold text-slate-900 mb-2">{title2}</h2>
            <FormattedCopy content={body2} className="text-slate-600 leading-relaxed" />
          </div>
        </section>

        <section className={`grid grid-cols-1 md:grid-cols-3 ${ROW_GAP} ${ROW_SPACING}`}>
          <div className="md:col-span-2 flex flex-col justify-center">
            <h2 className="text-xl font-semibold text-slate-900 mb-2">{title3}</h2>
            <FormattedCopy content={body3} className="text-slate-600 leading-relaxed" />
          </div>
          <div className="md:col-span-1 flex items-center justify-center md:justify-end">
            <div className="w-full aspect-[4/5] max-w-sm rounded-lg overflow-hidden bg-slate-100">
              {about3 ? (
                <img src={about3} alt="" className="w-full h-full object-cover" style={{ objectPosition: pos3 }} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400 text-sm">Image 3</div>
              )}
            </div>
          </div>
        </section>
      </Container>
    </div>
  );
}
