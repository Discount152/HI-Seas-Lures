import { redirect } from "next/navigation";

/**
 * Product list is no longer a separate page; /shop is the single catalog.
 * Redirect so bookmarks and old links still work.
 */
export default function ProductListRedirect() {
  redirect("/shop");
}
