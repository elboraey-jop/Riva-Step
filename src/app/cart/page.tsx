"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Tag, Trash2 } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { getProductHref } from "@/lib/slug";

export default function CartPage() {
  const {
    products,
    cart,
    subtotal,
    discountAmount,
    promoCode,
    promoApplied,
    promoError,
    applyPromo,
    removePromo,
    updateCartQty,
    removeFromCart,
    shipping,
  } = useRivaStore();

  const [codeInput, setCodeInput] = useState("");
  const afterDiscount = Math.max(0, subtotal - discountAmount);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink mb-8 text-center">
        Shopping Bag
      </h1>

      {cart.length === 0 ? (
        <div className="bg-card border border-border p-14 text-center space-y-4">
          <ShoppingBag className="w-8 h-8 text-ink-muted stroke-[1.4] mx-auto" />
          <h2 className="font-editorial text-2xl text-ink">Your bag is empty</h2>
          <p className="text-xs text-ink-muted">
            Explore our latest women&apos;s handbags and footwear.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <Link
              href="/shop/bags"
              className="px-6 py-3 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold"
            >
              Shop Bags
            </Link>
            <Link
              href="/shop/shoes"
              className="px-6 py-3 rounded-full border border-burgundy text-burgundy text-xs uppercase tracking-wider font-semibold"
            >
              Shop Shoes
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 divide-y divide-border border-t border-border">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantLabel}`}
                className="flex gap-4 py-5"
              >
                <Link
                  href={getProductHref(
                    products.find((p) => p.id === item.productId) ?? {
                      id: item.productId,
                    }
                  )}
                  className="relative w-24 h-28 bg-studio overflow-hidden shrink-0"
                >
                  <Image
                    src={item.image}
                    alt={item.nameEn}
                    fill
                    sizes="96px"
                    unoptimized={
                      !item.image.startsWith("/") &&
                      !item.image.includes("res.cloudinary.com")
                    }
                    className="object-cover"
                  />
                </Link>
                <div className="flex-1 flex flex-col justify-between">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-gold">
                        {item.department === "bags" ? "Handbag" : "Footwear"}
                      </p>
                      <h3 className="text-sm sm:text-base font-medium text-ink">
                        {item.nameEn}
                      </h3>
                      {item.variantLabel && (
                        <p className="text-xs text-ink-muted">{item.variantLabel}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.productId, item.variantLabel)}
                      className="text-ink-muted hover:text-burgundy p-1"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <div className="inline-flex items-center border border-border bg-card">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.variantLabel, item.qty - 1)
                        }
                        className="w-8 h-8 flex items-center justify-center"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-3 text-xs font-num font-semibold">
                        {item.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.productId, item.variantLabel, item.qty + 1)
                        }
                        className="w-8 h-8 flex items-center justify-center"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm sm:text-base font-num font-semibold text-burgundy">
                      {formatEGP(item.price * item.qty)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-4 p-6 bg-card border border-border space-y-4 sticky top-24">
            <h2 className="text-xs uppercase tracking-[0.18em] font-semibold text-ink">
              Order Summary
            </h2>

            {promoApplied ? (
              <div className="flex items-center justify-between px-3 py-2 bg-blush/60 text-burgundy text-xs font-medium">
                <span className="flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  {promoCode} (-{formatEGP(discountAmount)})
                </span>
                <button type="button" onClick={removePromo} className="underline">
                  Remove
                </button>
              </div>
            ) : (
              <div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value)}
                    placeholder="Promo code (RIVA10)"
                    className="flex-1 px-3 py-2 bg-cream border border-border text-xs focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => applyPromo(codeInput)}
                    className="px-4 py-2 bg-cream-deep text-burgundy text-xs font-semibold"
                  >
                    Apply
                  </button>
                </div>
                {promoError && (
                  <p className="text-[11px] text-red-700 mt-1">{promoError}</p>
                )}
              </div>
            )}

            <div className="space-y-2 text-xs pt-2 border-t border-border">
              <div className="flex justify-between text-ink-muted">
                <span>Subtotal</span>
                <span className="font-num font-semibold text-ink">
                  {formatEGP(subtotal)}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Discount</span>
                  <span className="font-num">-{formatEGP(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-ink-muted">
                <span>Free Shipping Threshold</span>
                <span className="font-num font-semibold">
                  {formatEGP(shipping.freeShippingThreshold)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-ink pt-3 border-t border-border">
                <span>Total</span>
                <span className="font-num text-burgundy">
                  {formatEGP(afterDiscount)}
                </span>
              </div>
            </div>

            <Link
              href="/checkout"
              className="block w-full py-3.5 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold text-center hover:bg-burgundy-deep transition"
            >
              Proceed to Checkout
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
