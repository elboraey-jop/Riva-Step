"use client";

import React, { useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { getProductHref } from "@/lib/slug";

const SNAPPY_SPRING = {
  type: "spring" as const,
  stiffness: 460,
  damping: 33,
  mass: 0.55,
};

export function ShoesFloatingStage() {
  const { products, merchandising, addToCart, setQuickInspectId } =
    useRivaStore();
  const didDragRef = useRef(false);

  const stageShoes = useMemo(() => {
    const byId = new Map(products.map((p) => [p.id, p]));
    const curated = merchandising.shoesStageProductIds
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p && p.active));
    if (curated.length > 0) return curated;
    return products
      .filter((p) => p.department === "shoes" && p.active)
      .slice(0, 5);
  }, [products, merchandising.shoesStageProductIds]);

  const [idx, setIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState<number>(38);

  if (stageShoes.length === 0) return null;

  const total = stageShoes.length;
  const safeIdx = ((idx % total) + total) % total;
  const prevIdx = (safeIdx - 1 + total) % total;
  const nextIdx = (safeIdx + 1) % total;

  const current = stageShoes[safeIdx];

  const availableSizes =
    current.shoeSpecs?.sizes.filter((s) => s.stock > 0) ?? [];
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

        {/* Pre-mounted Zero-Lag GPU Floating Stage */}
        <div className="relative py-3">
          <div className="relative h-[190px] sm:h-[260px] flex items-center justify-center">
            {stageShoes.map((shoe, i) => {
              const isActive = i === safeIdx;
              const isPrev = total > 1 && i === prevIdx;
              const isNext =
                total > 2
                  ? i === nextIdx
                  : total === 2 && i === nextIdx && !isPrev;

              const role = isActive
                ? "active"
                : isPrev
                  ? "prev"
                  : isNext
                    ? "next"
                    : "hidden";

              const animateTarget =
                role === "active"
                  ? {
                      x: "0%",
                      y: 0,
                      scale: 1,
                      opacity: 1,
                      rotate: 0,
                    }
                  : role === "prev"
                    ? {
                        x: "-92%",
                        y: 48,
                        scale: 0.48,
                        opacity: 0.38,
                        rotate: -6,
                      }
                    : role === "next"
                      ? {
                          x: "92%",
                          y: 48,
                          scale: 0.48,
                          opacity: 0.38,
                          rotate: 6,
                        }
                      : {
                          x: "0%",
                          y: 26,
                          scale: 0.35,
                          opacity: 0,
                          rotate: 0,
                        };

              return (
                <motion.div
                  key={shoe.id}
                  initial={false}
                  animate={animateTarget}
                  transition={SNAPPY_SPRING}
                  drag={isActive ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.14}
                  onDragStart={() => {
                    didDragRef.current = true;
                  }}
                  onDragEnd={(_, info) => {
                    if (info.offset.x > 32 || info.velocity.x > 300) {
                      setIdx((p) => p - 1);
                    } else if (info.offset.x < -32 || info.velocity.x < -300) {
                      setIdx((p) => p + 1);
                    }
                    setTimeout(() => {
                      didDragRef.current = false;
                    }, 0);
                  }}
                  onClick={() => {
                    if (isActive) {
                      if (!didDragRef.current) setQuickInspectId(shoe.id);
                    } else if (isPrev) {
                      setIdx((p) => p - 1);
                    } else if (isNext) {
                      setIdx((p) => p + 1);
                    }
                  }}
                  style={{
                    willChange: "transform, opacity",
                    zIndex: isActive ? 20 : isPrev || isNext ? 10 : 0,
                    pointerEvents: role === "hidden" ? "none" : "auto",
                    filter: isPrev || isNext ? "blur(1.5px)" : "none",
                  }}
                  className={`absolute flex flex-col items-center justify-center w-[54%] max-w-[225px] sm:w-[44%] sm:max-w-[330px] select-none ${
                    isActive
                      ? "cursor-grab active:cursor-grabbing"
                      : "cursor-pointer hover:opacity-75 transition-opacity"
                  }`}
                >
                  <Image
                    src={shoe.cutoutImage || shoe.images[0]}
                    alt={shoe.nameEn}
                    width={360}
                    height={260}
                    unoptimized={
                      !(shoe.cutoutImage || shoe.images[0]).startsWith("/") &&
                      !(shoe.cutoutImage || shoe.images[0]).includes("res.cloudinary.com")
                    }
                    draggable={false}
                    className="h-36 sm:h-56 w-auto max-w-full object-contain drop-shadow-[0_24px_24px_rgba(34,17,21,0.16)]"
                  />
                  <div
                    className={`w-32 sm:w-48 h-2.5 rounded-full bg-ink/10 blur-md mt-2 transition-opacity duration-150 ${
                      isActive ? "opacity-100" : "opacity-0"
                    }`}
                  />
                </motion.div>
              );
            })}
          </div>

          {/* Minimal Metadata & EU Size Selector */}
          <div className="mt-10 sm:mt-12 flex flex-col items-center text-center gap-3.5">
            <motion.div
              key={current.id}
              initial={{ opacity: 0.4, y: 3 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14, ease: "easeOut" }}
            >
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
                {current.compareAtPrice &&
                  current.compareAtPrice > current.price && (
                    <span className="text-xs line-through text-ink-muted">
                      {formatEGP(current.compareAtPrice)}
                    </span>
                  )}
              </div>
            </motion.div>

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
                href={getProductHref(current)}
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
