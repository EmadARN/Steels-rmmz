import { describe, expect, it } from "vitest";
import { combinedQuantity, validQuantity } from "@/lib/quantity";
import { lineTotal, sumMinor } from "@/lib/money";

describe("industrial quantities", () => {
  it("retains database precision and never silently caps a request", () => {
    expect(combinedQuantity(0.1, 0.2, "kg")).toBe(0.3);
    expect(combinedQuantity(1000000, 1, "meter")).toBeNull();
    for (const n of [0, -1, NaN, Infinity, 0.0001, 1.1234]) expect(validQuantity(n)).toBe(false);
  });
  it("only accepts whole pieces and sheets", () => {
    for (const unit of ["piece", "sheet"]) expect(validQuantity(1.5, unit)).toBe(false);
    expect(validQuantity(1.001, "meter")).toBe(true);
  });
  it("keeps exact minor units and rejects unsafe totals", () => {
    expect(lineTotal(999999.999, 100000001)).toBe(100000000899999);
    expect(() => lineTotal(1.1234, 5)).toThrow();
    expect(() => sumMinor([Number.MAX_SAFE_INTEGER, 1])).toThrow();
  });
});
