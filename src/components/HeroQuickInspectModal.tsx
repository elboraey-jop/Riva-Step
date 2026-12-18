"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Heart, Minus, Plus, ShoppingBag, X } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";

export function HeroQuickInspectModal() {
  const {
    quickInspectId,
    setQuickInspectId,
    products,
    addToCart,
    isWishlisted,
    toggleWishlist,
  } = useRivaStore();

  const product = products.find((p) => p.id === quickInspectId);
  const [specsOpen, setSpecsOpen] = useState(false);
  const [selectedSize, setSelectedSize] = useState<number>(38);
  const [prevInspectId, setPrevInspectId] = useState<string | null>(quickInspectId);

  if (quickInspectId !== prevInspectId) {
    setPrevInspectId(quickInspectId);
    setSpecsOpen(false);
    if (product?.shoeSpecs) {
      const firstAvail = product.shoeSpecs.sizes.find((s) => s.stock > 0)?.size;
      const has38 = product.shoeSpecs.sizes.some(
        (s) => s.size === 38 && s.stock > 0
      );
      setSelectedSize(has38 ? 38 : firstAvail ?? 38);
    }
  }

  const availableSizes =
    product?.shoeSpecs?.sizes.filter((s) => s.stock > 0) ?? [];
  const activeSize =
    availableSizes.find((s) => s.size === selectedSize)?.size ??
    availableSizes[0]?.size ??
    38;

  useEffect(() => {
    if (!product) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setQuickInspectId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [product, setQuickInspectId]);

  const wishlisted = product ? isWishlisted(product.id) : false;
  const hasDiscount = Boolean(
    product?.compareAtPrice && product.compareAtPrice > product.price
  );
  const discountPercent =
    product && hasDiscount
      ? Math.round(
          ((product.compareAtPrice! - product.price) / product.compareAtPrice!) *
            100
        )
      : 0;

  const isShoes = product?.department === "shoes";
  const stageCaption =
    isShoes && availableSizes.length > 0
      ? `EU ${availableSizes[0].size} – ${availableSizes[availableSizes.length - 1].size}`
      : product?.bagSpecs?.dimensions;

  return (
    <AnimatePresence>
      {product && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQuickInspectId(null)}
            className="fixed inset-0 bg-ink/50 backdrop-blur-xs"
          />

          <motion.div
            initial={{ y: "100%", opacity: 0.7 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 310, damping: 32 }}
            className="relative z-10 w-full sm:max-w-3xl bg-cream rounded-t-[28px] sm:rounded-2xl border border-border/80 shadow-[0_28px_70px_rgba(34,17,21,0.28)] overflow-hidden max-h-[90vh] flex flex-col"
          >
            <button
              type="button"
              onClick={() => setQuickInspectId(null)}
              aria-label="Close"
              className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-cream/90 backdrop-blur-md border border-border/80 flex items-center justify-center text-ink-muted hover:text-burgundy hover:border-burgundy transition shadow-xs"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="overflow-y-auto grid grid-cols-1 sm:grid-cols-12">
              {/* Warm Studio Spotlight Stage */}
              <div className="sm:col-span-6 relative flex flex-col items-center justify-center px-6 pt-6 pb-5 sm:p-8 bg-[radial-gradient(circle_at_50%_42%,#ffffff_0%,#f5f0ea_62%,#ece2d8_100%)] border-b sm:border-b-0 sm:border-r border-border/70">
                <div className="sm:hidden w-10 h-1 rounded-full bg-ink/15 absolute top-2.5 left-1/2 -translate-x-1/2" />

                {hasDiscount && (
                  <span className="absolute top-4 left-4 px-2.5 py-0.5 bg-burgundy text-cream text-[10px] font-num tracking-[0.1em] font-semibold">
                    -{discountPercent}%
                  </span>
                )}

                <div className="h-[195px] sm:h-[290px] w-full flex flex-col items-center justify-center">
                  <motion.img
                    key={product.id}
                    src={product.cutoutImage || product.images[0]}
                    alt={product.nameEn}
                    initial={{ opacity: 0, scale: 0.92, rotateY: 16 }}
                    animate={{ opacity: 1, scale: 1, rotateY: 0 }}
                    whileHover={{ scale: 1.04, rotateY: -6 }}
                    transition={{ type: "spring", stiffness: 240, damping: 22 }}
                    className="max-h-[180px] sm:max-h-[265px] max-w-full object-contain drop-shadow-[0_22px_26px_rgba(74,8,23,0.18)]"
                  />
                  <div className="w-28 sm:w-36 h-2.5 rounded-full bg-burgundy-deep/12 blur-md mt-2" />
                </div>

                {stageCaption && (
                  <p className="mt-3 text-[10px] font-num tracking-[0.2em] uppercase text-ink-muted/80">
                    {stageCaption}
                  </p>
                )}
              </div>

              {/* Editorial Info & Actions Panel */}
              <div className="sm:col-span-6 p-5 sm:p-8 flex flex-col justify-center text-center sm:text-left">
                <p className="text-[10px] tracking-[0.24em] uppercase text-gold font-semibold">
                  {product.brand}
                </p>

                <h3 className="font-editorial text-2xl sm:text-3xl font-semibold text-ink mt-1">
                  {product.nameEn}
                </h3>

                <div className="flex items-center justify-center sm:justify-start gap-2.5 mt-2 font-num">
                  <span className="text-lg font-bold text-burgundy">
                    {formatEGP(product.price)}
                  </span>
                  {hasDiscount && (
                    <span className="text-xs line-through text-ink-muted">
                      {formatEGP(product.compareAtPrice!)}
                    </span>
                  )}
                </div>

                <p className="text-xs sm:text-[13px] text-ink-muted leading-relaxed mt-3">
                  {product.descriptionAr}
                </p>

                {isShoes && availableSizes.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[10px] uppercase tracking-[0.18em] text-ink-muted font-medium">
                      EU Size — <span className="font-num text-ink">{activeSize}</span>
                    </p>
                    <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-1.5">
                      {availableSizes.map((s) => (
                        <button
                          key={s.size}
                          type="button"
                          onClick={() => setSelectedSize(s.size)}
                          className={`w-9 h-9 rounded-full font-num text-xs font-medium border transition ${
                            activeSize === s.size
                              ? "bg-burgundy text-cream border-burgundy"
                              : "bg-card text-ink border-border hover:border-burgundy"
                          }`}
                        >
                          {s.size}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mt-5 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      addToCart(
                        product,
                        isShoes ? `EU ${activeSize}` : "",
                        1,
                        true
                      );
                      setQuickInspectId(null);
                    }}
                    className="flex-1 h-12 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.15em] font-semibold flex items-center justify-center gap-2 hover:bg-burgundy-deep transition shadow-sm"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isShoes ? `Add Size ${activeSize}` : "Add to Bag"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={wishlisted ? "Remove from saved" : "Save piece"}
                    className={`w-12 h-12 shrink-0 rounded-full border flex items-center justify-center transition ${
                      wishlisted
                        ? "bg-burgundy text-cream border-burgundy"
                        : "bg-card text-ink-muted border-border hover:border-burgundy hover:text-burgundy"
                    }`}
                  >
                    <Heart
                      className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`}
                    />
                  </button>
                </div>

                {(product.bagSpecs || product.shoeSpecs) && (
                  <div className="mt-5 border-t border-border/80 pt-3 text-left">
                    <button
                      type="button"
                      onClick={() => setSpecsOpen((prev) => !prev)}
                      className="w-full py-1.5 flex items-center justify-between text-[11px] uppercase tracking-[0.16em] font-semibold text-ink hover:text-burgundy transition"
                    >
                      <span>Specifications</span>
                      {specsOpen ? (
                        <Minus className="w-3.5 h-3.5 text-ink-muted" />
                      ) : (
                        <Plus className="w-3.5 h-3.5 text-ink-muted" />
                      )}
                    </button>

                    <AnimatePresence initial={false}>
                      {specsOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22 }}
                          className="overflow-hidden"
                        >
                          {product.bagSpecs && (
                            <dl className="pt-2.5 pb-1 space-y-2 text-xs">
                              <div className="flex justify-between gap-4 border-b border-border/60 pb-1.5">
                                <dt className="text-ink-muted">Dimensions</dt>
                                <dd className="font-num font-medium text-ink text-right">
                                  {product.bagSpecs.dimensions}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4 border-b border-border/60 pb-1.5">
                                <dt className="text-ink-muted">Straps</dt>
                                <dd className="text-ink text-right">
                                  {product.bagSpecs.strapType}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4 border-b border-border/60 pb-1.5">
                                <dt className="text-ink-muted">Material</dt>
                                <dd className="text-ink text-right">
                                  {product.bagSpecs.material}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4">
                                <dt className="text-ink-muted">Capacity</dt>
                                <dd className="text-ink text-right">
                                  {product.bagSpecs.capacityNote}
                                </dd>
                              </div>
                            </dl>
                          )}

                          {product.shoeSpecs && (
                            <dl className="pt-2.5 pb-1 space-y-2 text-xs">
                              <div className="flex justify-between gap-4 border-b border-border/60 pb-1.5">
                                <dt className="text-ink-muted">Material</dt>
                                <dd className="text-ink text-right">
                                  {product.shoeSpecs.material}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4 border-b border-border/60 pb-1.5">
                                <dt className="text-ink-muted">Sole</dt>
                                <dd className="text-ink text-right">
                                  {product.shoeSpecs.soleType}
                                </dd>
                              </div>
                              <div className="flex justify-between gap-4">
                                <dt className="text-ink-muted">Available Sizes</dt>
                                <dd className="font-num font-medium text-ink text-right">
                                  {availableSizes.map((s) => `EU ${s.size}`).join(", ")}
                                </dd>
                              </div>
                            </dl>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <Link
                  href={`/shop/${product.id}`}
                  onClick={() => setQuickInspectId(null)}
                  className="mt-4 inline-flex items-center justify-center sm:justify-start gap-1.5 text-[11px] tracking-[0.16em] uppercase font-medium text-ink-muted hover:text-burgundy transition"
                >
                  <span>View Full Piece</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
