"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { getProductHref } from "@/lib/slug";

const LEFT_SPECS = [
  { num: "01", title: "Supple Eco-Leather", note: "Scratch-resistant fine grain" },
  { num: "02", title: "Structured Silhouette", note: "Holds its form effortlessly" },
];

export function BagAnatomyEditorial() {
  const { products } = useRivaStore();
  const activeBags = products
    .filter((p) => p.active && p.department === "bags")
    .sort((a, b) => a.shopOrder - b.shopOrder);
  const bag =
    activeBags.find((p) => p.shopOrder === 11) ??
    activeBags[10] ??
    activeBags.find((p) => p.cutoutImage) ??
    activeBags[0];

  if (!bag) return null;

  const imgSrc = bag.cutoutImage || bag.images[0];
  if (!imgSrc) return null;

  const isUnopt =
    !imgSrc.startsWith("/") && !imgSrc.includes("res.cloudinary.com");

  return (
    <section className="w-full max-w-5xl mx-auto px-4 sm:px-8 py-12 sm:py-20">
      <div className="relative">
        {/* Layer 0 (z-0): Deep Burgundy Editorial Card */}
        <div className="relative z-0 rounded-2xl bg-burgundy text-cream h-[175px] sm:h-[215px] md:h-[245px] px-5 pt-4 sm:px-9 sm:pt-6">
          <div className="flex items-center justify-between text-[10px] tracking-[0.24em] uppercase text-gold-light">
            <span>Signature Craft</span>
            <span>Day to Evening</span>
          </div>
        </div>

        {/* Layer 1 (z-10): Full Bag Cutout (Left Strap Arm sits BEHIND headline) */}
        <Image
          src={imgSrc}
          alt={bag.nameEn}
          width={400}
          height={400}
          unoptimized={isUnopt}
          className="absolute z-10 left-1/2 -translate-x-1/2 top-[46px] sm:top-[56px] md:top-[62px] h-[245px] sm:h-[305px] md:h-[355px] w-auto object-contain drop-shadow-[0_22px_26px_rgba(74,8,23,0.24)] select-none pointer-events-none"
        />

        {/* Layer 2 (z-20): Display Headline threading BETWEEN left and right strap arms */}
        <div className="absolute z-20 inset-x-0 top-[82px] sm:top-[98px] md:top-[106px] text-center px-3 pointer-events-none">
          <h2 className="font-editorial font-semibold uppercase text-cream/95 tracking-[0.08em] sm:tracking-[0.14em] text-[28px] sm:text-[46px] lg:text-[68px] leading-none select-none">
            {bag.nameEn}
          </h2>
        </div>

        {/* Layer 3 (z-30): Right Strap Arm Overlay (sits IN FRONT OF headline) */}
        <Image
          src={imgSrc}
          alt=""
          aria-hidden="true"
          width={400}
          height={400}
          unoptimized={isUnopt}
          style={{ clipPath: "inset(0 0 46% 50%)" }}
          className="absolute z-30 left-1/2 -translate-x-1/2 top-[46px] sm:top-[56px] md:top-[62px] h-[245px] sm:h-[305px] md:h-[355px] w-auto object-contain drop-shadow-[0_4px_8px_rgba(34,17,21,0.35)] select-none pointer-events-none"
        />

        {/* Mobile Specs (below overhanging bag) */}
        <div className="md:hidden pt-[132px] sm:pt-[165px] flex flex-col items-center">
          <div className="w-full divide-y divide-border border-t border-border">
            {[
              ...LEFT_SPECS,
              {
                num: "03",
                title: "Two Straps Included",
                note: "Shoulder & crossbody styling",
              },
            ].map((s) => (
              <div key={s.num} className="py-3.5 flex items-baseline gap-3">
                <span className="font-num text-[11px] text-gold font-semibold">
                  {s.num}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">{s.title}</h3>
                  <p className="text-xs text-ink-muted">{s.note}</p>
                </div>
              </div>
            ))}
          </div>

          <Link
            href={getProductHref(bag)}
            className="mt-5 inline-flex items-center gap-2 text-[11px] tracking-[0.16em] uppercase font-semibold text-burgundy hover:underline"
          >
            <span>Discover {bag.nameEn}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Desktop 3-Column Flanking Specs (md+) */}
        <div className="hidden md:grid md:grid-cols-12 md:items-end md:gap-6 pt-8 min-h-[190px] px-2">
          <div className="md:col-span-4 pb-5 space-y-4">
            {LEFT_SPECS.map((s) => (
              <div
                key={s.num}
                className="pt-3 border-t border-border flex items-baseline gap-3"
              >
                <span className="font-num text-[11px] text-gold font-semibold">
                  {s.num}
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ink">{s.title}</h3>
                  <p className="text-xs text-ink-muted">{s.note}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Center spacer reserving clean breathing room for overhanging bag body */}
          <div className="md:col-span-4" aria-hidden="true" />

          <div className="md:col-span-4 pb-5 md:pl-4 space-y-3 border-t border-border pt-4">
            <div className="flex items-baseline gap-3">
              <span className="font-editorial text-5xl lg:text-6xl font-semibold text-burgundy leading-none">
                2
              </span>
              <div>
                <h3 className="text-sm font-semibold text-ink">
                  Straps Included
                </h3>
                <p className="text-xs text-ink-muted">
                  Shoulder &amp; crossbody versatility
                </p>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href={getProductHref(bag)}
                className="inline-flex items-center gap-2 text-xs tracking-[0.16em] uppercase font-semibold text-burgundy hover:underline"
              >
                <span>Discover {bag.nameEn}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
