import { describe, it, expect } from "vitest";
import { lineTotal, sumMinor, formatMinor } from "@/lib/money";

describe("lineTotal", () => {
  it("multiplies integer quantities exactly", () => {
    expect(lineTotal(3, 1_450_000)).toBe(4_350_000);
  });
  it("handles 3-decimal quantities without float drift", () => {
    expect(lineTotal(2.5, 1_000_000)).toBe(2_500_000);
    expect(lineTotal(0.125, 800_000)).toBe(100_000);
  });
  it("rejects invalid input", () => {
    expect(() => lineTotal(0, 100)).toThrow();
    expect(() => lineTotal(1, -5)).toThrow();
    expect(() => lineTotal(Number.NaN, 100)).toThrow();
  });
});

describe("sumMinor", () => {
  it("ignores null lines and sums integers", () => {
    expect(sumMinor([100, null, 250])).toBe(350);
    expect(sumMinor([])).toBe(0);
  });
});

describe("formatMinor", () => {
  it("treats IRR minor units as rials (no /100 scaling)", () => {
    const out = formatMinor(1_450_000, "IRR", "en");
    expect(out).toContain("1,450,000");
  });
  it("falls back gracefully on bad currency instead of throwing", () => {
    expect(() => formatMinor(100, "NOT_A_CCY", "en")).not.toThrow();
  });
});
