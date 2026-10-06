"use client";

import { Fragment, useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import type { HomeData, Product } from "@/lib/api";
import { isOutOfStock, subscribeNewsletter } from "@/lib/api";
import { useCopy } from "@/hooks/useCopy";
import { useSiteImages } from "@/contexts/SiteImagesContext";
import PhotoSlot from "./PhotoSlot";
import { ProductTile, RailCard, PourPlaceholderTile, RailPlaceholderCard } from "./cards";
import LatestPourRail from "./LatestPourRail";

/** Render an eyebrow string, coloring any "·" separator with the brass accent. */
function Eyebrow({ text }: { text: string }): ReactNode {
  const parts = text.split("\u00b7");
  if (parts.length === 1) return text;
  return parts.map((part, i) => (
    <Fragment key={i}>
      {part}
      {i < parts.length - 1 ? <span className="u">{"\u00b7"}</span> : null}
    </Fragment>
  ));
}

function Multiline({ text }: { text: string }): ReactNode {
  const lines = text.split("\n");
  return lines.map((line, i) => (
    <Fragment key={i}>
      {line}
      {i < lines.length - 1 ? <br /> : null}
    </Fragment>
  ));
}

function firstNonEmpty(...lists: (Product[] | undefined)[]): Product[] {
  for (const l of lists) {
    if (l && l.length > 0) return l;
  }
  return [];
}

function dedupe(list: Product[]): Product[] {
  const seen = new Set<number>();
  const out: Product[] = [];
  for (const p of list) {
    if (!seen.has(p.id)) {
      seen.add(p.id);
      out.push(p);
    }
  }
  return out;
}

function resolvePourList(data: HomeData, key: "current_pour" | "latest_pour", legacy: Product[]): Product[] {
  const resolved = data[key];
  if (Array.isArray(resolved)) return resolved;
  return legacy;
}

export default function EditorialHome({ data }: { data: HomeData }) {
  const { getSiteImageUrl, getSiteImageObjectPosition } = useSiteImages();

  // ---- copy ----
  const heroEyebrow = useCopy("home.hero.eyebrow", "HI Seas Lures \u00b7 Maker-run on Oahu");
  const heroHeadline = useCopy("home.hero.headline", "Hand-poured lures, made on Oahu for real water.");
  const heroSubhead = useCopy(
    "home.hero.subhead",
    "Small-batch soft plastics shaped by hand, poured in limited color runs, and checked for clean action before they make it into the shop."
  );
  const heroPrimary = useCopy("home.hero.primary_cta", "Shop the current pour");
  const heroPrimaryUrl = useCopy("home.hero.primary_cta_url", "/shop");
  const heroSecondary = useCopy("home.hero.secondary_cta", "Our story");
  const heroSecondaryUrl = useCopy("home.hero.secondary_cta_url", "/about");
  const heroPhotoTag = useCopy("home.hero.photo_tag", "Hero: soft plastics on the bench");

  const cpEyebrow = useCopy("home.current_pour.eyebrow", "The Current Pour");
  const cpHeading = useCopy("home.current_pour.heading", "Fresh-poured profiles\nfor saltwater days.");
  const cpLink = useCopy("home.current_pour.shop_link", "See everything in the shop");
  const cpLinkUrl = useCopy("home.current_pour.shop_link_url", "/shop");

  const csEyebrow = useCopy("home.craft_story.eyebrow", "At the Bench");
  const csHeading = useCopy("home.craft_story.heading", "The finish is\nthe signature.");
  const csBody1 = useCopy(
    "home.craft_story.body_1",
    "A HI Seas run is handled one piece at a time: color, flash, shape, hardware, and final feel all get checked before a bait leaves the bench."
  );
  const csBody2 = useCopy(
    "home.craft_story.body_2",
    "The goal is not factory-perfect sameness. It is a clean swim, a careful finish, and a lure that still looks touched by a person when it reaches the tackle tray."
  );
  const csLink = useCopy("home.craft_story.link", "Read the full story");
  const csLinkUrl = useCopy("home.craft_story.link_url", "/about");
  const csPhotoTag = useCopy("home.craft_story.photo_tag", "Pour table / final pass");

  const ftEyebrow = useCopy("home.field_tested.eyebrow", "Field-tested \u00b7 Where shortcuts show");
  const ftHeading = useCopy("home.field_tested.heading", "Tested, adjusted, and poured again.");
  const ftBody = useCopy(
    "home.field_tested.body",
    "Boat decks, current, glare, and strike marks show what a profile is doing in real use. The notes from those days shape what gets tuned, retired, or poured again."
  );
  const ftCta = useCopy("home.field_tested.cta", "View stories");
  const ftCtaUrl = useCopy("home.field_tested.cta_url", "/stories");
  const ftPhotoTag = useCopy("home.field_tested.photo_tag", "Wet deck / lure near water");
  const ftP1k = useCopy("home.field_tested.proof_1_label", "Current");
  const ftP1l = useCopy("home.field_tested.proof_1_line", "Action checked under pressure");
  const ftP2k = useCopy("home.field_tested.proof_2_label", "Finish");
  const ftP2l = useCopy("home.field_tested.proof_2_line", "Wear points watched after use");
  const ftP3k = useCopy("home.field_tested.proof_3_label", "Notes");
  const ftP3l = useCopy("home.field_tested.proof_3_line", "Only useful feedback makes the next run");

  const lpEyebrow = useCopy("home.latest_pour.eyebrow", "Latest Pour");
  const lpHeading = useCopy("home.latest_pour.heading", "The latest batch,\nready for the water.");

  const sgEyebrow = useCopy("home.stories_gateway.eyebrow", "Stories");
  const sgHeading = useCopy("home.stories_gateway.heading", "From the bench and the water.");
  const sgBody = useCopy(
    "home.stories_gateway.body",
    "Pour notes, field observations, and the occasional write-up from the bench."
  );
  const sgLink = useCopy("home.stories_gateway.link", "View stories");
  const sgLinkUrl = useCopy("home.stories_gateway.link_url", "/stories");

  const nlEyebrow = useCopy("home.newsletter.eyebrow", "The pour note");
  const nlHeading = useCopy("home.newsletter.heading", "Get word when the next run lands.");
  const nlBody = useCopy(
    "home.newsletter.body",
    "Release notes, bench details, and the occasional water report - sent only when there is something worth sharing."
  );
  const nlPlaceholder = useCopy("home.newsletter.placeholder", "you@email.com");
  const nlButton = useCopy("home.newsletter.button", "Subscribe");
  const nlSuccess = useCopy("home.newsletter.success_message", "You're on the list. We'll be in touch.");
  const nlError = useCopy("home.newsletter.error_message", "Something went wrong. Try again.");

  const cpEmpty = useCopy("home.current_pour.empty", "No products have been added yet");
  const lpEmpty = useCopy("home.latest_pour.empty", "No products have been added yet");

  // ---- product selection (server-resolved with client legacy fallback) ----
  const currentPour = useMemo(
    () =>
      resolvePourList(
        data,
        "current_pour",
        dedupe(firstNonEmpty(data?.featured, data?.highlights_new, data?.highlights_limited)).slice(0, 3)
      ),
    [data]
  );
  const latestPour = useMemo(
    () =>
      resolvePourList(
        data,
        "latest_pour",
        dedupe(firstNonEmpty(data?.highlights_new, data?.featured, data?.highlights_best_sellers)).slice(0, 8)
      ),
    [data]
  );
  const newIds = useMemo(() => new Set((data?.highlights_new ?? []).map((p) => p.id)), [data]);
  const isNew = (p: Product) =>
    newIds.has(p.id) && !p.is_limited_drop && !p.is_home_fallback && !isOutOfStock(p);

  // ---- newsletter ----
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubscribe(e: FormEvent) {
    e.preventDefault();
    const value = email.trim();
    if (!value) return;
    setStatus("loading");
    setMessage("");
    try {
      await subscribeNewsletter(value);
      setStatus("success");
      setMessage(nlSuccess);
      setEmail("");
    } catch {
      setStatus("error");
      setMessage(nlError);
    }
  }

  // ---- scroll reveal + field parallax ----
  useEffect(() => {
    const root = document.documentElement;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const margin = 200;

    const collectRevealEls = () =>
      Array.from(document.querySelectorAll<HTMLElement>(".storefront-home-ref .reveal:not(.in)"));

    const isNearViewport = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // In/near viewport, or already scrolled past above — never leave passed sections hidden.
      return (
        (rect.top < vh + margin && rect.bottom > -margin) ||
        rect.bottom <= 0
      );
    };

    const revealEls = collectRevealEls();

    if (reduce || !("IntersectionObserver" in window)) {
      revealEls.forEach((el) => el.classList.add("in"));
      return;
    }

    root.classList.add("js");

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.01, rootMargin: "200px 0px 200px 0px" }
    );

    const revealVisible = () => {
      collectRevealEls().forEach((el) => {
        if (isNearViewport(el)) {
          el.classList.add("in");
          io.unobserve(el);
        } else {
          io.observe(el);
        }
      });
    };

    revealVisible();

    const onScrollCheck = () => {
      collectRevealEls().forEach((el) => {
        if (isNearViewport(el)) {
          el.classList.add("in");
          io.unobserve(el);
        }
      });
    };

    window.addEventListener("scroll", onScrollCheck, { passive: true });

    const fieldPh = document.getElementById("fieldPh");
    function onScroll() {
      if (!fieldPh || !fieldPh.parentElement) return;
      const r = fieldPh.parentElement.getBoundingClientRect();
      fieldPh.style.transform = `translateY(${r.top * -0.08}px)`;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScrollCheck);
      window.removeEventListener("scroll", onScroll);
      root.classList.remove("js");
    };
  }, [data]);

  return (
    <>
      {/* 1 · HERO */}
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow reveal in">
              <Eyebrow text={heroEyebrow} />
            </p>
            <h1 className="reveal in d1">{heroHeadline}</h1>
            <p className="reveal in d2">{heroSubhead}</p>
            <div className="cta reveal in d3">
              <Link className="btn btn-ink" href={heroPrimaryUrl}>
                {heroPrimary}
              </Link>
              <Link className="txtlink" href={heroSecondaryUrl}>
                {heroSecondary}
              </Link>
            </div>
          </div>
          <div className="hero-media reveal in d2">
            <PhotoSlot
              tone="warm"
              imageUrl={getSiteImageUrl("hero_banner")}
              objectPosition={getSiteImageObjectPosition("hero_banner")}
              phototag={heroPhotoTag}
              alt={heroHeadline}
            />
          </div>
        </div>
      </section>

      {/* 2 · THE CURRENT POUR */}
      <section className="sec paper">
        <div className="wrap">
          <div className="sec-open reveal">
            <div className="lead">
              <p className="eyebrow">{cpEyebrow}</p>
              <h2>
                <Multiline text={cpHeading} />
              </h2>
            </div>
          </div>
          <div className="edit">
            {currentPour.length === 0 ? (
              <>
                <PourPlaceholderTile variant="feature" message={cpEmpty} />
                <div className="side">
                  <PourPlaceholderTile variant="mini" message={cpEmpty} index={1} delayClass="d1" />
                  <PourPlaceholderTile variant="mini" message={cpEmpty} index={2} delayClass="d2" />
                </div>
              </>
            ) : (
              <>
                <ProductTile
                  product={currentPour[0]}
                  variant="feature"
                  index={0}
                  isNew={isNew(currentPour[0])}
                  phototag="Current batch detail"
                  fallbackImage={getSiteImageUrl("current_pour_feature")}
                />
                {currentPour[1] || currentPour[2] ? (
                  <div className="side">
                    {currentPour[1] ? (
                      <ProductTile
                        product={currentPour[1]}
                        variant="mini"
                        index={1}
                        isNew={isNew(currentPour[1])}
                        delayClass="d1"
                        phototag="Macro detail"
                        fallbackImage={getSiteImageUrl("current_pour_mini_1")}
                      />
                    ) : null}
                    {currentPour[2] ? (
                      <ProductTile
                        product={currentPour[2]}
                        variant="mini"
                        index={2}
                        isNew={isNew(currentPour[2])}
                        delayClass="d2"
                        phototag="On the bench"
                        fallbackImage={getSiteImageUrl("current_pour_mini_2")}
                      />
                    ) : null}
                  </div>
                ) : null}
              </>
            )}
          </div>
          <div style={{ marginTop: 44, display: "flex", justifyContent: "center" }}>
            <Link className="txtlink reveal" href={cpLinkUrl}>
              {cpLink}
            </Link>
          </div>
        </div>
      </section>

      {/* 3 · CRAFT STORY */}
      <section className="sec sand">
        <div className="wrap craft">
          <div className="im reveal">
            <PhotoSlot
              tone="warm"
              mark="bench"
              imageUrl={getSiteImageUrl("craft_story")}
              objectPosition={getSiteImageObjectPosition("craft_story")}
              phototag={csPhotoTag}
              alt={csHeading.replace(/\n/g, " ")}
            />
          </div>
          <div className="body reveal d1">
            <p className="eyebrow">{csEyebrow}</p>
            <h2>
              <Multiline text={csHeading} />
            </h2>
            <p>{csBody1}</p>
            <p>{csBody2}</p>
            <Link className="txtlink more" href={csLinkUrl}>
              {csLink}
            </Link>
          </div>
        </div>
      </section>

      {/* 4 · FIELD-TESTED */}
      <section className="field">
        <PhotoSlot
          tone="ocean"
          mark="wave"
          id="fieldPh"
          imageUrl={getSiteImageUrl("field_tested")}
          objectPosition={getSiteImageObjectPosition("field_tested")}
          phototag={ftPhotoTag}
        />
        <div className="veil" />
        <div className="glow" />
        <div className="wrap">
          <div className="inner reveal">
            <p className="eyebrow">
              <Eyebrow text={ftEyebrow} />
            </p>
            <h2>{ftHeading}</h2>
            <p>{ftBody}</p>
            <div className="proof">
              <div className="p">
                <div className="k">{ftP1k}</div>
                <div className="l">{ftP1l}</div>
              </div>
              <div className="p">
                <div className="k">{ftP2k}</div>
                <div className="l">{ftP2l}</div>
              </div>
              <div className="p">
                <div className="k">{ftP3k}</div>
                <div className="l">{ftP3l}</div>
              </div>
            </div>
            <div style={{ marginTop: 36 }}>
              <Link className="btn btn-line-dk" href={ftCtaUrl}>
                {ftCta}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5 · LATEST POUR RAIL */}
      <section className="sec paper">
        <div className="wrap">
          <div className="sec-open reveal">
            <div className="lead">
              <p className="eyebrow">{lpEyebrow}</p>
              <h2>
                <Multiline text={lpHeading} />
              </h2>
            </div>
          </div>
        </div>
        <div className="wrap reveal">
          <LatestPourRail>
            {latestPour.length > 0
              ? latestPour.map((p, i) => (
                  <RailCard
                    key={p.id}
                    product={p}
                    index={i}
                    isNew={isNew(p)}
                    fallbackImage={getSiteImageUrl(`latest_pour_${(i % 4) + 1}`)}
                  />
                ))
              : Array.from({ length: 4 }, (_, i) => (
                  <RailPlaceholderCard key={`lp-empty-${i}`} message={lpEmpty} index={i} />
                ))}
          </LatestPourRail>
        </div>
      </section>

      {/* 6 · STORIES BRIDGE */}
      <section className="sec sand stories-bridge">
        <div className="wrap">
          <div className="stories-bridge-inner reveal">
            <div className="stories-bridge-label">
              <p className="eyebrow">{sgEyebrow}</p>
            </div>
            <div className="stories-bridge-content">
              <h2 className="stories-bridge-h">{sgHeading}</h2>
              <p className="stories-bridge-line">{sgBody}</p>
              <Link className="txtlink more" href={sgLinkUrl}>
                {sgLink}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 7 · NEWSLETTER */}
      <section className="news">
        <div className="wrap">
          <div className="news-band reveal">
            <div className="news-copy">
              <p className="eyebrow">{nlEyebrow}</p>
              <h2>{nlHeading}</h2>
              <p>{nlBody}</p>
            </div>
            <form className="form" onSubmit={handleSubscribe}>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={nlPlaceholder}
                aria-label="Email"
                required
                disabled={status === "loading"}
              />
              <button className="btn btn-ink" type="submit" disabled={status === "loading"}>
                {nlButton}
              </button>
            </form>
            {message ? (
              <p className={`note ${status === "success" ? "ok" : "err"}`}>{message}</p>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
