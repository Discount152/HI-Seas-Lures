/**
 * Easter egg storefront copy defaults. Same keys as storefront-copy-defaults;
 * merged with bo_easter_copy when easter=1. Superusers override in Back Office.
 */
import { getAllDefaults } from "./storefront-copy-defaults";

export function getEasterDefaults(): Record<string, string> {
  return { ...getAllDefaults() };
}
