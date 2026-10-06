"use client";

import Link from "next/link";
import { isOutOfStock, type Product } from "@/lib/api";
import { useCopy } from "@/hooks/useCopy";
import PhotoSlot from "./PhotoSlot";

type Tone = "ocean" | "warm" | "sand";

const TONES: Tone[] = ["ocean", "warm", "sand"];

export function toneForIndex(i: number): Tone {
  return TONES[i % TONES.length];
}

type CardModel = {
  href: string;
  name: string;
  desc: string;
  price: string;
  priceClass: string;
  badge: string | null;
  badgeClass: string;
  stateClass: string;
  imageUrl?: string;
};

function useProductCardModel(p: Product, isNew: boolean, fallbackImage?: string): CardModel {
  const soldLabel = useCopy("home.product.badge_sold", "Sold out");
  const limitedLabel = useCopy("home.product.badge_limited", "Limited run");
  const newLabel = useCopy("home.product.badge_new", "New pour");
  const priceSold = useCopy("home.product.price_sold", "Sold out");
  const fallbackDesc = useCopy("home.product.fallback_description", "Hand-poured soft plastic profile.");

  const soldOut = Boolean(p.is_home_fallback) || isOutOfStock(p);
  const limited = Boolean(p.is_limited_drop);

  let badge: string | null = null;
  let badgeClass = "";
  let stateClass = "";
  let price = p.price_formatted;
  let priceClass = "";

  if (soldOut) {
    badge = soldLabel;
    badgeClass = "sold";
    stateClass = "is-sold-out";
    price = priceSold;
    priceClass = "sold";
  } else if (limited) {
    badge = limitedLabel;
    badgeClass = "limited";
  } else if (isNew) {
    badge = newLabel;
    badgeClass = "";
  }

  const imageUrl = p.image_url && p.image_url.length > 0 ? p.image_url : fallbackImage || undefined;

  return {
    href: `/products/${p.slug}`,
    name: p.name,
    desc: p.description && p.description.trim().length > 0 ? p.description : fallbackDesc,
    price,
    priceClass,
    badge,
    badgeClass,
    stateClass,
    imageUrl,
  };
}

type ProductTileProps = {
  product: Product;
  variant: "feature" | "mini";
  index: number;
  isNew?: boolean;
  phototag?: string;
  fallbackImage?: string;
  delayClass?: string;
};

export function ProductTile({
  product,
  variant,
  index,
  isNew = false,
  phototag,
  fallbackImage,
  delayClass = "",
}: ProductTileProps) {
  const m = useProductCardModel(product, isNew, fallbackImage);
  return (
    <Link
      className={`tile ${variant} product-card ${m.stateClass} reveal ${delayClass}`.trim()}
      href={m.href}
      aria-disabled={m.stateClass === "is-sold-out" ? true : undefined}
    >
      <div className="frame">
        {m.badge ? <span className={`product-badge ${m.badgeClass}`.trim()}>{m.badge}</span> : null}
        <PhotoSlot tone={toneForIndex(index)} imageUrl={m.imageUrl} alt={m.name} phototag={phototag} />
      </div>
      <div className="cap">
        <div>
          <div className="nm">{m.name}</div>
          <div className="dsc">{m.desc}</div>
        </div>
        <div className={`pr ${m.priceClass}`.trim()}>{m.price}</div>
      </div>
    </Link>
  );
}

type RailCardProps = {
  product: Product;
  index: number;
  isNew?: boolean;
  fallbackImage?: string;
};

export function RailCard({ product, index, isNew = false, fallbackImage }: RailCardProps) {
  const m = useProductCardModel(product, isNew, fallbackImage);
  return (
    <Link
      className={`rcard product-card ${m.stateClass}`.trim()}
      href={m.href}
      aria-disabled={m.stateClass === "is-sold-out" ? true : undefined}
    >
      <div className="frame">
        {m.badge ? <span className={`product-badge ${m.badgeClass}`.trim()}>{m.badge}</span> : null}
        <PhotoSlot tone={toneForIndex(index)} imageUrl={m.imageUrl} alt={m.name} />
      </div>
      <div className="cap">
        <div>
          <div className="nm">{m.name}</div>
          <div className="dsc">{m.desc}</div>
        </div>
        <div className={`pr ${m.priceClass}`.trim()}>{m.price}</div>
      </div>
    </Link>
  );
}

type PlaceholderTileProps = {
  variant: "feature" | "mini";
  message: string;
  index?: number;
  delayClass?: string;
};

export function PourPlaceholderTile({ variant, message, index = 0, delayClass = "" }: PlaceholderTileProps) {
  return (
    <div
      className={`tile ${variant} product-card is-empty reveal ${delayClass}`.trim()}
      role="status"
      aria-label={message}
    >
      <div className="frame">
        <PhotoSlot tone={toneForIndex(index)} alt="" />
      </div>
      <div className="cap">
        <div>
          <div className="nm">{message}</div>
        </div>
      </div>
    </div>
  );
}

type RailPlaceholderProps = {
  message: string;
  index?: number;
};

export function RailPlaceholderCard({ message, index = 0 }: RailPlaceholderProps) {
  return (
    <div className="rcard product-card is-empty" role="status" aria-label={message}>
      <div className="frame">
        <PhotoSlot tone={toneForIndex(index)} alt="" />
      </div>
      <div className="cap">
        <div>
          <div className="nm">{message}</div>
        </div>
      </div>
    </div>
  );
}
