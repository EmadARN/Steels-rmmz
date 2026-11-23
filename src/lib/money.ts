// Money as integer minor units — never floating point (brief §10.5).
export function lineTotal(quantity: number, unitPriceMinor: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) throw new Error("invalid qty");
  if (!Number.isFinite(unitPriceMinor) || unitPriceMinor < 0) throw new Error("invalid price");
  // quantity may carry 3 decimals; use integer milli-quantity to stay exact
  const milli = Math.round(quantity * 1000);
  return Math.floor((milli * unitPriceMinor) / 1000);
}
export function sumMinor(lines: Array<number | null>): number {
  return lines.reduce<number>((acc, v) => acc + (v ?? 0), 0);
}
export function formatMinor(minor: number, currency: string, locale: string): string {
  try {
    return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 0 }).format(minor / (currency === "IRR" || currency === "IRT" ? 1 : 100));
  } catch {
    return `${minor} ${currency}`;
  }
}
