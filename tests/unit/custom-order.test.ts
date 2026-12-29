import { it, expect } from "vitest";
import { customSchema } from "@/lib/custom-order";

const spec = {
  material: "Sheet",
  grade: "316L",
  dimensions: "2 × 1250 × 2500 mm",
  unit: "kg",
  quantity: "12.125",
};

it("accepts precise custom requests and trims specifications", () => {
  expect(customSchema.parse({ ...spec, grade: " 316L " })).toEqual({ ...spec, quantity: 12.125 });
});

it("rejects incomplete specifications, forged units and incompatible quantities", () => {
  for (const invalid of [
    { material: " " },
    { grade: "" },
    { dimensions: "" },
    { quantity: "1.0001" },
    { quantity: "0" },
    { unit: "piece" },
    { unit: "sheet" },
    { unit: "unknown" },
  ]) {
    expect(customSchema.safeParse({ ...spec, ...invalid }).success).toBe(false);
  }
});
