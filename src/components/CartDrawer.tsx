"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { getProductHref } from "@/lib/slug";

export function CartDrawer() {
  const {
    products,
    cart,
    cartCount,
    subtotal,
    discountAmount,
    shipping,
    promoCode,
    promoApplied,
    promoError,
    applyPromo,
    removePromo,
    cartOpen,
    setCartOpen,
    updateCartQty,
    removeFromCart,
  } = useRivaStore();

  const pathname = usePathname();
  const [codeInput, setCodeInput] = useState("");

  useEffect(() => {
    setCartOpen(false);
  }, [pathname, setCartOpen]);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const threshold = shipping.freeShippingThreshold;
  const freeProgress = shipping.freeShippingEnabled
    ? Math.min(100, Math.round((afterDiscount / threshold) * 100))
    : 0;
  const remainingForFree = Math.max(0, threshold - afterDiscount);

  return (
    <AnimatePresence>
      {cartOpen && (
        <div className="fixed inset-x-0 top-0 bottom-14 lg:bottom-0 z-50 flex justify-end no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCartOpen(false)}
            className="fixed inset-x-0 top-0 bottom-14 lg:bottom-0 bg-ink/40 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 32 }}
            className="relative z-10 w-[84vw] max-w-[360px] sm:w-full sm:max-w-md bg-cream h-full flex flex-col border-l border-border shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-border bg-card flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-4 h-4 text-burgundy stroke-[1.6]" />
                <h2 className="text-sm uppercase tracking-[0.14em] font-semibold text-ink">
                  Shopping Bag ({cartCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                aria-label="Close bag"
                className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-burgundy transition"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Free Shipping Progress */}
            {shipping.freeShippingEnabled && cart.length > 0 && (
              <div className="px-5 py-3 bg-cream-deep/60 border-b border-border">
                <div className="flex items-center justify-between text-[11px] font-medium text-ink mb-1.5">
                  <span>
                    {remainingForFree === 0
                      ? "Complimentary shipping unlocked"
                      : `Add ${formatEGP(remainingForFree)} more for complimentary shipping`}
                  </span>
                  <span className="font-num text-burgundy">{freeProgress}%</span>
                </div>
                <div className="h-[2px] bg-border overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${freeProgress}%` }}
                    className="h-full bg-burgundy"
                  />
                </div>
              </div>
            )}

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                  <ShoppingBag className="w-8 h-8 text-ink-muted stroke-[1.3] mb-3" />
                  <h3 className="font-editorial text-2xl text-ink mb-1">
                    Your bag is empty
                  </h3>
                  <p className="text-xs text-ink-muted mb-6 max-w-xs leading-relaxed">
                    Discover our curated women&apos;s handbags and footwear.
                  </p>
                  <div className="flex gap-2.5 w-full max-w-xs">
                    <Link
                      href="/shop/bags"
                      onClick={() => setCartOpen(false)}
                      className="flex-1 py-3 px-2 rounded-full bg-burgundy text-cream text-[11px] whitespace-nowrap uppercase tracking-wider font-semibold text-center"
                    >
                      Shop Bags
                    </Link>
                    <Link
                      href="/shop/shoes"
                      onClick={() => setCartOpen(false)}
                      className="flex-1 py-3 px-2 rounded-full border border-burgundy text-burgundy text-[11px] whitespace-nowrap uppercase tracking-wider font-semibold text-center"
                    >
                      Shop Shoes
                    </Link>
                  </div>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantLabel}`}
                    className="flex gap-3.5 pb-4 border-b border-border/70"
                  >
                    <Link
                      href={getProductHref(
                        products.find((p) => p.id === item.productId) ?? {
                          id: item.productId,
                        }
                      )}
                      onClick={() => setCartOpen(false)}
                      className="relative w-20 h-24 bg-studio overflow-hidden shrink-0"
                    >
                      <Image
                        src={item.image}
                        alt={item.nameEn}
                        fill
                        sizes="80px"
                        unoptimized={
                          !item.image.startsWith("/") &&
                          !item.image.includes("res.cloudinary.com")
                        }
                        className="object-cover"
                      />
                    </Link>

                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            href={getProductHref(
                              products.find((p) => p.id === item.productId) ?? {
                                id: item.productId,
                              }
                            )}
                            onClick={() => setCartOpen(false)}
                            className="text-xs sm:text-sm font-medium text-ink line-clamp-1 hover:text-burgundy"
                          >
                            {item.nameEn}
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              removeFromCart(item.productId, item.variantLabel)
                            }
                            aria-label="Remove"
                            className="text-ink-muted hover:text-burgundy p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {item.variantLabel && (
                          <p className="text-[11px] text-ink-muted mt-0.5">
                            {item.variantLabel}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between mt-2">
                        <div className="inline-flex items-center border border-border bg-card">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(
                                item.productId,
                                item.variantLabel,
                                item.qty - 1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-ink"
                            aria-label="Decrease"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2.5 text-xs font-num font-semibold">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQty(
                                item.productId,
                                item.variantLabel,
                                item.qty + 1
                              )
                            }
                            className="w-7 h-7 flex items-center justify-center text-ink"
                            aria-label="Increase"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-xs sm:text-sm font-num font-semibold text-burgundy">
                          {formatEGP(item.price * item.qty)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Summary Footer */}
            {cart.length > 0 && (
              <div className="p-5 bg-card border-t border-border space-y-3.5">
                {promoApplied ? (
                  <div className="flex items-center justify-between px-3 py-2 bg-blush/60 text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-burgundy">
                      <Tag className="w-3.5 h-3.5" />
                      {promoCode} (-{formatEGP(discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={removePromo}
                      className="text-ink-muted hover:text-burgundy underline"
                    >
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
                        className="flex-1 px-3 py-2 bg-cream border border-border text-xs focus:outline-none focus:border-burgundy"
                      />
                      <button
                        type="button"
                        onClick={() => applyPromo(codeInput)}
                        className="px-4 py-2 bg-cream-deep text-burgundy text-xs font-semibold hover:bg-burgundy hover:text-cream transition"
                      >
                        Apply
                      </button>
                    </div>
                    {promoError && (
                      <p className="text-[11px] text-red-700 mt-1">{promoError}</p>
                    )}
                  </div>
                )}

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-ink-muted">
                    <span>Subtotal</span>
                    <span className="font-num font-medium text-ink">
                      {formatEGP(subtotal)}
                    </span>
                  </div>
                  {discountAmount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-medium">
                      <span>Discount</span>
                      <span className="font-num">-{formatEGP(discountAmount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm font-semibold text-ink pt-2 border-t border-border/70">
                    <span>Estimated Total</span>
                    <span className="font-num text-burgundy">
                      {formatEGP(afterDiscount)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2 pt-1">
                  <Link
                    href="/cart"
                    onClick={() => setCartOpen(false)}
                    className="col-span-2 py-3 rounded-full border border-border text-ink text-xs font-semibold text-center hover:border-burgundy transition"
                  >
                    View Bag
                  </Link>
                  <Link
                    href="/checkout"
                    onClick={() => setCartOpen(false)}
                    className="col-span-3 py-3 rounded-full bg-burgundy text-cream text-xs font-semibold text-center hover:bg-burgundy-deep transition"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
