import type { HomeData } from "@/lib/api";
import { fetchHome } from "@/lib/api";
import HomePageClient from "./HomePageClient";

const EMPTY_HOME: HomeData = {
  featured: [],
  limited_drop_product: null,
  highlights_new: [],
  highlights_limited: [],
  highlights_best_sellers: [],
  current_pour: [],
  latest_pour: [],
  shapes: [],
  free_shipping_threshold_cents: 0,
  free_shipping_threshold_formatted: null,
  show_limited_drop: false,
};

export default async function HomePage() {
  let initialHomeData = EMPTY_HOME;
  try {
    initialHomeData = await fetchHome();
  } catch (err) {
    console.error("[homepage] fetchHome failed:", err);
  }

  return <HomePageClient initialHomeData={initialHomeData} />;
}
