export function formatMoney(value: number, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatMaterialPrice(minPrice: number | null, maxPrice: number | null, currency = "INR", pricingStatus?: string) {
  if (minPrice === null || maxPrice === null || pricingStatus === "review_required") return "Price unavailable";
  const min = formatMoney(minPrice, currency);
  if (minPrice === maxPrice) return min;
  return `${min}–${formatMoney(maxPrice, currency)}`;
}

export function materialPriceLabel(pricingStatus: string) {
  if (pricingStatus === "sourced_index") return "Indicative index";
  if (pricingStatus === "sourced_range") return "Indicative sample price";
  return "Price needs review";
}
