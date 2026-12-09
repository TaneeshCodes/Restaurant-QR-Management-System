/**
 * Format integer paise as Indian Rupees (e.g. 34500 -> "₹345", 34550 -> "₹345.50").
 * Uses consistent integer display when .00 so prices align cleanly in tabular columns.
 */
export function formatPaise(paise: number): string {
  const rupees = paise / 100;
  const hasFraction = paise % 100 !== 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * UI-only GST estimate from subtotal paise.
 * Final tax and totals are always computed server-side.
 */
export function estimateGstPaise(subtotalPaise: number, gstRatePercent: number): number {
  return Math.round((subtotalPaise * gstRatePercent) / 100);
}
