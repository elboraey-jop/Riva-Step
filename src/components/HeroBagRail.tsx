"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";

export function HeroBagRail() {
  const { products, merchandising, setQuickInspectId } = useRivaStore();

  const railBags = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const curated = merchandising.heroRailProductIds
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.active));
    if (curated.length > 0) return curated;
    return products.filter((p) => p.department === "bags" && p.active).slice(0, 7);
  }, [products, merchandising.heroRailProductIds]);

  const [activeIndex, setActiveIndex] = useState(0);

  if (railBags.length === 0) return null;

  const safeIndex = Math.min(activeIndex, railBags.length - 1);
  const activeBag = railBags[safeIndex];
  const prevIdx = (safeIndex - 1 + railBags.length) % railBags.length;
  const nextIdx = (safeIndex + 1) % railBags.length;

  const stepPrev = () =>
    setActiveIndex((i) => (i - 1 + railBags.length) % railBags.length);
  const stepNext = () =>
    setActiveIndex((i) => (i + 1) % railBags.length);

  return (
    <section className="relative overflow-x-clip bg-cream border-b border-border/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 sm:pt-9 pb-9 sm:pb-12">
        {/* Minimal Luxury Eyebrow */}
        <div className="text-center mb-6 sm:mb-8">
          <p className="text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-ink-muted font-medium">
            ON THE RAIL &nbsp;·&nbsp; RIVA STEP ATELIER
          </p>
        </div>

        {/* ===================== DESKTOP BOUTIQUE RAIL (lg+) ===================== */}
        <div className="hidden lg:block max-w-6xl mx-auto">
          {/* Slim Champagne-Brass Rail + Wall Brackets */}
          <div className="relative flex items-center">
            <div className="w-2.5 h-2.5 rounded-full bg-gold border border-cream shadow-sm shrink-0" />
            <div className="flex-1 h-[6px] brass-rail-slim rounded-full mx-[-2px]" />
            <div className="w-2.5 h-2.5 rounded-full bg-gold border border-cream shadow-sm shrink-0" />
          </div>

          {/* Hanging Cutout Bags */}
          <div className="perspective-rail flex items-start justify-center gap-2 px-4 -mt-[3px] min-h-[345px]">
            {railBags.map((bag, idx) => {
              const isActive = idx === safeIndex;
              const anchorX = bag.hookAnchorX ?? 50;
              const turnAngle = isActive ? 0 : idx < safeIndex ? 30 : -30;

              return (
                <motion.button
                  key={bag.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onFocus={() => setActiveIndex(idx)}
                  onClick={() => setQuickInspectId(bag.id)}
                  animate={{
                    flexGrow: isActive ? 2.3 : 0.82,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 220,
                    damping: 26,
                  }}
                  className="relative basis-0 min-w-[78px] flex flex-col items-center focus:outline-none cursor-pointer group"
                >
                  {/* Brass Ring & Hook aligned to bag's exact handle apex */}
                  <div
                    className="relative w-full h-5 pointer-events-none"
                    style={{ maxWidth: isActive ? "230px" : "130px" }}
                  >
                    <div
                      className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
                      style={{ left: `${anchorX}%` }}
                    >
                      <div
                        className={`w-2.5 h-2.5 rounded-full border-[1.5px] transition-colors ${
                          isActive
                            ? "bg-burgundy border-gold"
                            : "bg-gold-light border-[#8E6A36]"
                        }`}
                      />
                      <div className="w-[2px] h-3.5 bg-gradient-to-b from-gold to-[#8E6A36]" />
                    </div>
                  </div>

                  {/* Pure Transparent Bag Cutout with 3D Turn + Subtle Sway */}
                  <motion.div
                    animate={{
                      rotateY: turnAngle,
                      scale: isActive ? 1.05 : 0.84,
                      opacity: isActive ? 1 : 0.84,
                      y: isActive ? 4 : 0,
                      rotateZ: isActive ? [0, -1.2, 0.5, 0] : 0,
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 210,
                      damping: 22,
                      rotateZ: { duration: 0.7, ease: "easeOut" },
                    }}
                    style={{ transformOrigin: "top center", transformStyle: "preserve-3d" }}
                    className="w-full h-[290px] flex items-start justify-center -mt-1"
                  >
                    <img
                      src={bag.cutoutImage || bag.images[0]}
                      alt={bag.nameEn}
                      draggable={false}
                      className={`max-h-[278px] w-auto object-contain select-none transition-[filter] duration-300 ${
                        isActive
                          ? "drop-shadow-[0_22px_22px_rgba(74,8,23,0.16)]"
                          : "drop-shadow-[0_10px_12px_rgba(34,17,21,0.08)]"
                      }`}
                    />
                  </motion.div>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* ===================== MOBILE TOUCH-SWIPE HANGING STAGE (< lg) ===================== */}
        <div className="lg:hidden relative">
          {/* Slim Full-Width Brass Rail */}
          <div className="relative flex items-center px-2">
            <div className="w-2 h-2 rounded-full bg-gold shrink-0" />
            <div className="flex-1 h-[5px] brass-rail-slim rounded-full mx-[-2px]" />
            <div className="w-2 h-2 rounded-full bg-gold shrink-0" />
          </div>

          {/* Focused 3-Silhouette Perspective Stage */}
          <div className="perspective-rail relative h-[270px] sm:h-[310px] flex items-start justify-center overflow-hidden -mt-[2px]">
            {/* Left Peeking Bag (Previous) */}
            <button
              type="button"
              onClick={stepPrev}
              aria-label="Previous bag"
              className="absolute left-0 sm:left-4 top-2 w-[30%] flex flex-col items-center opacity-35 hover:opacity-60 transition focus:outline-none"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-gold" />
              <div className="w-[1.5px] h-3 bg-gold" />
              <img
                src={railBags[prevIdx].cutoutImage || railBags[prevIdx].images[0]}
                alt={railBags[prevIdx].nameEn}
                className="max-h-[165px] w-auto object-contain -mt-1 scale-90"
                style={{ transform: "rotateY(36deg)" }}
              />
            </button>

            {/* Center Active Bag (Swipeable + Tap to Inspect) */}
            <motion.div
              key={activeBag.id}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x > 40) stepPrev();
                else if (info.offset.x < -40) stepNext();
              }}
              initial={{ opacity: 0.4, scale: 0.9, rotateY: 20 }}
              animate={{
                opacity: 1,
                scale: 1,
                rotateY: 0,
                rotateZ: [0, -1.6, 0.7, 0],
              }}
              transition={{
                type: "spring",
                stiffness: 240,
                damping: 22,
                rotateZ: { duration: 0.65 },
              }}
              onClick={() => setQuickInspectId(activeBag.id)}
              style={{ transformOrigin: "top center" }}
              className="relative z-10 w-[56%] flex flex-col items-center cursor-grab active:cursor-grabbing"
            >
              <div className="relative w-full h-4 flex justify-center pointer-events-none">
                <div
                  className="absolute top-0 -translate-x-1/2 flex flex-col items-center"
                  style={{ left: `${activeBag.hookAnchorX ?? 50}%` }}
                >
                  <div className="w-2.5 h-2.5 rounded-full bg-burgundy border border-gold" />
                  <div className="w-[2px] h-3.5 bg-gold" />
                </div>
              </div>

              <img
                src={activeBag.cutoutImage || activeBag.images[0]}
                alt={activeBag.nameEn}
                draggable={false}
                className="max-h-[235px] sm:max-h-[270px] w-auto object-contain -mt-1 drop-shadow-[0_20px_22px_rgba(74,8,23,0.16)]"
              />
            </motion.div>

            {/* Right Peeking Bag (Next) */}
            <button
              type="button"
              onClick={stepNext}
              aria-label="Next bag"
              className="absolute right-0 sm:right-4 top-2 w-[30%] flex flex-col items-center opacity-35 hover:opacity-60 transition focus:outline-none"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-gold" />
              <div className="w-[1.5px] h-3 bg-gold" />
              <img
                src={railBags[nextIdx].cutoutImage || railBags[nextIdx].images[0]}
                alt={railBags[nextIdx].nameEn}
                className="max-h-[165px] w-auto object-contain -mt-1 scale-90"
                style={{ transform: "rotateY(-36deg)" }}
              />
            </button>

            {/* Subtle Left/Right Arrows */}
            <button
              type="button"
              onClick={stepPrev}
              aria-label="Previous"
              className="absolute left-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-cream/85 border border-border flex items-center justify-center text-ink-muted hover:text-burgundy"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={stepNext}
              aria-label="Next"
              className="absolute right-1 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-cream/85 border border-border flex items-center justify-center text-ink-muted hover:text-burgundy"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* ===================== CALM EDITORIAL CAPTION DOCK ===================== */}
        <div className="mt-4 sm:mt-6 text-center max-w-md mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeBag.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className="space-y-1"
            >
              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
                {activeBag.nameEn}
              </h1>
              <div className="flex items-center justify-center flex-wrap gap-x-2 text-xs text-ink-muted font-num">
                <span className="text-burgundy font-semibold">
                  {formatEGP(activeBag.price)}
                </span>
                {activeBag.compareAtPrice &&
                  activeBag.compareAtPrice > activeBag.price && (
                    <span className="text-[11px] line-through text-ink-muted/75">
                      {formatEGP(activeBag.compareAtPrice)}
                    </span>
                  )}
                <span className="text-border">|</span>
                <button
                  type="button"
                  onClick={() => setQuickInspectId(activeBag.id)}
                  className="hover:text-burgundy underline underline-offset-4 transition"
                >
                  Inspect piece
                </button>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Minimal Dash Progress */}
          <div className="flex items-center justify-center gap-1.5 mt-3.5">
            {railBags.map((b, i) => (
              <button
                key={b.id}
                type="button"
                aria-label={b.nameEn}
                onClick={() => setActiveIndex(i)}
                className={`h-[2px] transition-all ${
                  i === safeIndex
                    ? "w-6 bg-burgundy"
                    : "w-2.5 bg-border hover:bg-gold"
                }`}
              />
            ))}
          </div>

          {/* Minimal Dual CTAs */}
          <div className="mt-5 flex items-center justify-center gap-3">
            <Link
              href="/shop/bags"
              className="h-10 px-6 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold flex items-center justify-center hover:bg-burgundy-deep transition"
            >
              Shop Bags
            </Link>
            <Link
              href="/shop/shoes"
              className="h-10 px-6 rounded-full border border-burgundy/35 text-burgundy text-xs uppercase tracking-[0.14em] font-semibold flex items-center justify-center hover:bg-burgundy hover:text-cream transition"
            >
              Shop Shoes
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
