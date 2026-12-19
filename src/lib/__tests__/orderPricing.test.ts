import { describe, expect, it } from "vitest";
import {
  computeCouponDiscount,
  computeShippingFee,
} from "@/lib/orderPricing";
import type { Coupon, ShippingConfig, SiteSettings } from "@/types/store";

const shipping: ShippingConfig = {
  freeShippingEnabled: true,
  freeShippingThreshold: 2800,
  defaultFee: 90,
  estimatedDaysText: "2-4 days",
  governorates: [
    {
      id: "cairo",
      nameAr: "القاهرة",
      region: "القاهرة الكبرى",
      fee: 50,
      active: true,
      estimatedDays: "1-2",
    },
    {
      id: "alex",
      nameAr: "الإسكندرية",
      region: "الإسكندرية والقناة",
      fee: 70,
      active: false,
      estimatedDays: "2-3",
    },
  ],
};

const settings: SiteSettings = {
  brandName: "Riva Step",
  taglineEn: "",
  announcementText: "",
  promoCode: "LEGACY10",
  promoDiscountPercent: 10,
  promoActive: true,
  codEnabled: true,
  instapayEnabled: false,
  instapayAccount: "",
  instapayName: "",
  walletEnabled: false,
  walletProvider: "",
  walletNumber: "",
  depositNote: "",
  phone: "",
  whatsapp: "",
  instagram: "",
  tiktok: "",
  facebook: "",
  email: "",
  workingHours: "",
};

function makeCoupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    code: "RIVA10",
    type: "percent",
    value: 10,
    minOrder: 0,
    maxUses: 0,
    usedCount: 0,
    active: true,
    ...overrides,
  };
}

describe("computeShippingFee", () => {
  it("uses the active governorate fee", () => {
    expect(computeShippingFee(shipping, "القاهرة", 500)).toBe(50);
  });

  it("falls back to the default fee for inactive or unknown governorates", () => {
    expect(computeShippingFee(shipping, "الإسكندرية", 500)).toBe(90);
    expect(computeShippingFee(shipping, "غير معروف", 500)).toBe(90);
  });

  it("applies free shipping when threshold is reached", () => {
    expect(computeShippingFee(shipping, "القاهرة", 2800)).toBe(0);
    expect(computeShippingFee(shipping, "القاهرة", 2799)).toBe(50);
  });

  it("does not apply free shipping for a zero-value order", () => {
    expect(computeShippingFee(shipping, "القاهرة", 0)).toBe(50);
  });
});

describe("computeCouponDiscount", () => {
  it("returns zero with no promo code", () => {
    expect(computeCouponDiscount(1000, undefined, null, settings)).toEqual({
      discountAmount: 0,
    });
    expect(computeCouponDiscount(1000, "   ", null, settings)).toEqual({
      discountAmount: 0,
    });
  });

  it("applies percentage coupons with rounding", () => {
    const res = computeCouponDiscount(
      1450,
      "riva10",
      makeCoupon({ value: 15 }),
      settings
    );
    expect(res).toEqual({ discountAmount: 218, appliedCode: "RIVA10" });
  });

  it("applies fixed coupons without exceeding the subtotal", () => {
    const res = computeCouponDiscount(
      300,
      "RIVA10",
      makeCoupon({ type: "fixed", value: 500 }),
      settings
    );
    expect(res).toEqual({ discountAmount: 300, appliedCode: "RIVA10" });
  });

  it("respects minOrder, expiry, maxUses, and inactive flags", () => {
    expect(
      computeCouponDiscount(
        1000,
        "RIVA10",
        makeCoupon({ minOrder: 1500 }),
        settings
      )
    ).toEqual({ discountAmount: 0 });
    expect(
      computeCouponDiscount(
        1000,
        "RIVA10",
        makeCoupon({ expiresAt: new Date(Date.now() - 60_000).toISOString() }),
        settings
      )
    ).toEqual({ discountAmount: 0 });
    expect(
      computeCouponDiscount(
        1000,
        "RIVA10",
        makeCoupon({ maxUses: 5, usedCount: 5 }),
        settings
      )
    ).toEqual({ discountAmount: 0 });
    expect(
      computeCouponDiscount(
        1000,
        "RIVA10",
        makeCoupon({ active: false }),
        settings
      )
    ).toEqual({ discountAmount: 0 });
  });

  it("accepts a future expiry date", () => {
    const res = computeCouponDiscount(
      1000,
      "RIVA10",
      makeCoupon({ expiresAt: new Date(Date.now() + 60_000).toISOString() }),
      settings
    );
    expect(res.discountAmount).toBe(100);
  });

  it("falls back to the legacy promo in site settings", () => {
    const res = computeCouponDiscount(2000, "legacy10", null, settings);
    expect(res).toEqual({ discountAmount: 200, appliedCode: "LEGACY10" });
  });
});
