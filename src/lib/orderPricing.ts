import type { Coupon, ShippingConfig, SiteSettings } from "@/types/store";

export function computeShippingFee(
  shipping: ShippingConfig,
  governorate: string,
  afterDiscount: number
): number {
  if (
    shipping.freeShippingEnabled &&
    afterDiscount >= shipping.freeShippingThreshold &&
    afterDiscount > 0
  ) {
    return 0;
  }
  const gov = shipping.governorates.find(
    (g) => g.nameAr === governorate && g.active
  );
  return gov ? gov.fee : shipping.defaultFee;
}

export function computeCouponDiscount(
  subtotal: number,
  promoCode: string | undefined,
  coupon: Coupon | null,
  settings: SiteSettings
): { discountAmount: number; appliedCode?: string } {
  const cleanCode = promoCode?.trim().toUpperCase();
  if (!cleanCode) return { discountAmount: 0 };

  if (coupon && coupon.active) {
    const expired =
      coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now();
    const maxedOut = coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses;
    if (!expired && !maxedOut && subtotal >= (coupon.minOrder || 0)) {
      const amt =
        coupon.type === "fixed"
          ? Math.min(subtotal, Math.round(coupon.value))
          : Math.round((subtotal * coupon.value) / 100);
      return { discountAmount: Math.max(0, amt), appliedCode: coupon.code };
    }
    return { discountAmount: 0 };
  }

  // Fallback to legacy single promo in settings
  if (
    settings.promoActive &&
    settings.promoCode &&
    cleanCode === settings.promoCode.trim().toUpperCase()
  ) {
    return {
      discountAmount: Math.round(
        (subtotal * settings.promoDiscountPercent) / 100
      ),
      appliedCode: cleanCode,
    };
  }

  return { discountAmount: 0 };
}
