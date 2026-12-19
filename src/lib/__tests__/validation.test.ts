import { describe, expect, it } from "vitest";
import {
  formatSequentialOrderCode,
  getNextSequentialOrderCode,
  isValidEgyptPhone,
  normalizeEgyptPhone,
  parseSequentialOrderCode,
} from "@/lib/validation";

describe("Egyptian phone normalization & validation", () => {
  it("normalizes local, +20, and 0020 formats", () => {
    expect(normalizeEgyptPhone("01012345678")).toBe("01012345678");
    expect(normalizeEgyptPhone("+20 101 234 5678")).toBe("01012345678");
    expect(normalizeEgyptPhone("0020 1012345678")).toBe("01012345678");
  });

  it("validates Egyptian mobile prefixes", () => {
    expect(isValidEgyptPhone("01012345678")).toBe(true);
    expect(isValidEgyptPhone("+201112345678")).toBe(true);
    expect(isValidEgyptPhone("01212345678")).toBe(true);
    expect(isValidEgyptPhone("01312345678")).toBe(false);
    expect(isValidEgyptPhone("0101234567")).toBe(false);
    expect(isValidEgyptPhone("abc")).toBe(false);
  });
});

describe("sequential order codes", () => {
  it("formats and parses the first numbers", () => {
    expect(formatSequentialOrderCode(1)).toBe("RV-A001");
    expect(formatSequentialOrderCode(999)).toBe("RV-A999");
    expect(formatSequentialOrderCode(1000)).toBe("RV-B001");
    expect(parseSequentialOrderCode("rv-a001")).toBe(1);
    expect(parseSequentialOrderCode("RV-B001")).toBe(1000);
  });

  it("round-trips every sequence through a full cycle", () => {
    for (const seq of [1, 2, 500, 999, 1000, 25974, 25975, 51948, 52000]) {
      const code = formatSequentialOrderCode(seq);
      expect(parseSequentialOrderCode(code)).toBe(seq);
    }
  });

  it("rejects malformed codes", () => {
    expect(parseSequentialOrderCode("RV-001")).toBeNull();
    expect(parseSequentialOrderCode("RV-A000")).toBeNull();
    expect(parseSequentialOrderCode("XX-A001")).toBeNull();
  });

  it("picks the next available code from existing orders", () => {
    expect(getNextSequentialOrderCode([])).toBe("RV-A001");
    expect(getNextSequentialOrderCode(["RV-A001", "RV-A002"])).toBe("RV-A003");
    expect(getNextSequentialOrderCode(["RV-A999"])).toBe("RV-B001");
  });
});
