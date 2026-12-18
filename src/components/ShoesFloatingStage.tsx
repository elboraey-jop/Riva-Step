"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";

export function ShoesFloatingStage() {
  const { products, merchandising, addToCart, setQuickInspectId } = useRivaStore();
  const didDragRef = useRef(false);

  const stageShoes = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const curated = merchandising.shoesStageProductIds
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.active));
    if (curated.length > 0) return curated;
    return products.filter((p) => p.department === "shoes" && p.active).slice(0, 5);
  }, [products, merchandising.shoesStageProductIds]);

  const [idx, setIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number>(38);

  if (stageShoes.length === 0) return null;

  const safeIdx = ((idx % stageShoes.length) + stageShoes.length) % stageShoes.length;
  const prevIdx = (safeIdx - 1 + stageShoes.length) % stageShoes.length;
  const nextIdx = (safeIdx + 1) % stageShoes.length;

  const current = stageShoes[safeIdx];
  const prevShoe = stageShoes[prevIdx];
  const nextShoe = stageShoes[nextIdx];

  const availableSizes = current.shoeSpecs?.sizes.filter((s) => s.stock > 0) ?? [];
  const activeSize =
    availableSizes.find((s) => s.size === selectedSize)?.size ??
    availableSizes[0]?.size ??
    38;

  return (
    <section className="w-full py-12 sm:py-16 border-y border-border/80 bg-cream-deep/40 overflow-x-clip">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[10px] tracking-[0.26em] uppercase text-ink-muted">
              Footwear Studio
            </p>
            <h2 className="font-editorial text-2xl sm:text-4xl font-semibold text-ink mt-0.5">
              Selected Silhouettes
            </h2>
          </div>
          <Link
            href="/shop/shoes"
            className="inline-flex items-center gap-1.5 text-xs tracking-[0.14em] uppercase font-semibold text-burgundy hover:underline"
          >
            <span>View All</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Clean Floating Stage (Zero Boxes) */}
        <div className="relative py-4">
          <div className="relative grid grid-cols-12 items-center min-h-[190px] sm:min-h-[260px]">
            {/* Left Blurred Neighbor */}
            <button
              type="button"
              onClick={() => setIdx((p) => p - 1)}
              aria-label="Previous shoe"
              className="flex col-span-3 items-center justify-center translate-y-12 sm:translate-y-16 opacity-40 sm:opacity-35 blur-[1.5px] scale-75 hover:opacity-70 hover:blur-0 transition duration-300 cursor-pointer z-10"
            >
              <img
                src={prevShoe.cutoutImage || prevShoe.images[0]}
                alt={prevShoe.nameEn}
                className="h-20 sm:h-auto sm:max-h-36 w-auto max-w-none sm:max-w-full object-contain -rotate-6"
              />
            </button>

            {/* Center Levitating Shoe Cutout */}
            <div className="col-span-6 flex flex-col items-center justify-center relative z-20">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.16}
                  onDragStart={() => {
                    didDragRef.current = true;
                  }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 40) setIdx((p) => p - 1);
                    else if (info.offset.x < -40) setIdx((p) => p + 1);
                    setTimeout(() => {
                      didDragRef.current = false;
                    }, 0);
                  }}
                  onClick={() => {
                    if (!didDragRef.current) setQuickInspectId(current.id);
                  }}
                  initial={{ opacity: 0, scale: 0.92 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={{ duration: 0.28 }}
                  className="flex flex-col items-center cursor-grab active:cursor-grabbing"
                >
                  <motion.img
                    animate={{ y: [0, -7, 0] }}
                    transition={{ repeat: Infinity, duration: 3.8, ease: "easeInOut" }}
                    src={current.cutoutImage || current.images[0]}
                    alt={current.nameEn}
                    draggable={false}
                    className="h-36 sm:h-56 w-auto max-w-[210px] sm:max-w-full object-contain drop-shadow-[0_24px_24px_rgba(34,17,21,0.16)]"
                  />
                  <div className="w-32 sm:w-48 h-2.5 rounded-full bg-ink/10 blur-md mt-2" />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Right Blurred Neighbor */}
            <button
              type="button"
              onClick={() => setIdx((p) => p + 1)}
              aria-label="Next shoe"
              className="flex col-span-3 items-center justify-center translate-y-12 sm:translate-y-16 opacity-40 sm:opacity-35 blur-[1.5px] scale-75 hover:opacity-70 hover:blur-0 transition duration-300 cursor-pointer z-10"
            >
              <img
                src={nextShoe.cutoutImage || nextShoe.images[0]}
                alt={nextShoe.nameEn}
                className="h-20 sm:h-auto sm:max-h-36 w-auto max-w-none sm:max-w-full object-contain rotate-6"
              />
            </button>
          </div>

          {/* Minimal Metadata & EU Size Selector */}
          <div className="mt-10 sm:mt-12 flex flex-col items-center text-center gap-3.5">
            <div>
              <p className="text-[10px] tracking-[0.22em] uppercase text-gold font-medium">
                {current.brand}
              </p>
              <h3
                onClick={() => setQuickInspectId(current.id)}
                className="font-editorial text-2xl sm:text-3xl font-semibold text-ink cursor-pointer hover:text-burgundy transition"
              >
                {current.nameEn}
              </h3>
              <div className="mt-1 flex items-center justify-center gap-2.5 font-num">
                <span className="text-sm font-semibold text-burgundy">
                  {formatEGP(current.price)}
                </span>
                {current.compareAtPrice && current.compareAtPrice > current.price && (
                  <span className="text-xs line-through text-ink-muted">
                    {formatEGP(current.compareAtPrice)}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {availableSizes.map((s) => (
                <button
                  key={s.size}
                  type="button"
                  onClick={() => setSelectedSize(s.size)}
                  className={`w-9 h-9 rounded-full font-num text-xs font-medium border transition ${
                    activeSize === s.size
                      ? "bg-burgundy text-cream border-burgundy"
                      : "bg-cream text-ink border-border hover:border-burgundy"
                  }`}
                >
                  {s.size}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => addToCart(current, `EU ${activeSize}`, 1, true)}
                className="h-10 px-6 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold hover:bg-burgundy-deep transition"
              >
                Add Size {activeSize}
              </button>
              <Link
                href={`/shop/${current.id}`}
                className="h-10 px-5 rounded-full border border-border text-ink text-xs uppercase tracking-[0.14em] font-medium flex items-center hover:border-burgundy hover:text-burgundy transition"
              >
                Details
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
