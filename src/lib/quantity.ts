export function quantityStep(unit: string) {
  return unit === "piece" || unit === "sheet" ? 1 : 0.001;
}

export function validQuantity(value: number, unit = "kg") {
  return (
    Number.isFinite(value) &&
    value >= quantityStep(unit) &&
    value <= 1_000_000 &&
    (quantityStep(unit) === 1 ? Number.isInteger(value) : Math.round(value * 1000) / 1000 === value)
  );
}

export function combinedQuantity(current: number, extra: number, unit: string) {
  if (!validQuantity(extra, unit)) return null;
  const total = (Math.round(current * 1000) + Math.round(extra * 1000)) / 1000;
  return validQuantity(total, unit) ? total : null;
}

export const customUnits = ["kg", "meter", "piece", "sheet"] as const;
export const customKeys = ["material", "grade", "dimensions", "quantity", "unit"] as const;
