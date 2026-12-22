export type QuantityUnit = "kg" | "tonne" | "unknown";

export function calculateSampleTotal(minPricePerKg: number, maxPricePerKg: number, quantity: number | null, unit: QuantityUnit) {
  if (quantity === null) return { totalMin: undefined, totalMax: undefined };
  if (unit === "unknown") return null;

  const quantityInKg = unit === "tonne" ? quantity * 1000 : quantity;
  return {
    totalMin: minPricePerKg * quantityInKg,
    totalMax: maxPricePerKg * quantityInKg,
  };
}
