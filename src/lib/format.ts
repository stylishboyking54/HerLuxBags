const DEFAULT_CURRENCY = "GHS";
const DEFAULT_LOCALE = "en-GH";

/**
 * Formats a numeric price for HerLuxBags storefront display.
 * Uses Ghanaian Cedi (GH₵) as the default currency.
 */
export function formatPrice(
  amount: number,
  currency: string = DEFAULT_CURRENCY,
  locale: string = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
