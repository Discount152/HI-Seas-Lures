/**
 * Shared formatting utilities.
 */

/** Format cents as a Euro currency string, e.g. 1234 -> "€12.34" */
export function formatCents(cents: number): string {
  return `€${(cents / 100).toFixed(2)}`;
}
