/**
 * Shared chart helpers for backoffice (e.g. sparklines, polyline for SVG).
 */

/**
 * Generate SVG polyline points from a list of values (for a simple line chart).
 * Assumes drawing in a box of (width x height) with padding; y is inverted (higher value = lower y).
 */
export function polyline(
  values: number[],
  width: number,
  height: number,
  pad: number
): string {
  const n = values.length;
  if (n === 0) return "";
  const maxV = Math.max(...values, 1);
  const w = Math.max(width - pad * 2, 1);
  const h = Math.max(height - pad * 2, 1);
  return values
    .map((v, i) => {
      const x = pad + (n === 1 ? w / 2 : (i / (n - 1)) * w);
      const y = pad + (1 - v / maxV) * h;
      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(" ");
}
