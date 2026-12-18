"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function DepartmentPortal() {
  return (
    <section className="w-full max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7">
        {/* Handbags Diptych */}
        <Link
          href="/shop/bags"
          className="group relative bg-burgundy text-cream overflow-hidden p-6 sm:p-9 flex items-center justify-between min-h-[220px] sm:min-h-[250px] transition"
        >
          <div className="z-10 space-y-2 max-w-[55%]">
            <p className="text-[10px] tracking-[0.24em] uppercase text-gold-light">
              Collection 01
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold">
              Handbags
            </h2>
            <p className="text-xs text-cream/75 leading-relaxed">
              Crescent silhouettes, quilted classics & everyday totes.
            </p>
            <span className="inline-flex items-center gap-1.5 pt-2 text-[11px] tracking-[0.16em] uppercase font-semibold text-gold-light group-hover:translate-x-1 transition-transform">
              <span>Explore</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="w-36 h-44 sm:w-44 sm:h-52 flex items-center justify-center shrink-0">
            <img
              src="/images/bags/cutouts/bag-burgundy-crescent.webp"
              alt="Riva Step Handbags"
              decoding="async"
              className="max-h-full w-auto object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.35)] group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        </Link>

        {/* Footwear Diptych */}
        <Link
          href="/shop/shoes"
          className="group relative bg-studio text-ink border border-border overflow-hidden p-6 sm:p-9 flex items-center justify-between min-h-[220px] sm:min-h-[250px] transition hover:border-burgundy/40"
        >
          <div className="z-10 space-y-2 max-w-[55%]">
            <p className="text-[10px] tracking-[0.24em] uppercase text-gold">
              Collection 02
            </p>
            <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink">
              Footwear
            </h2>
            <p className="text-xs text-ink-muted leading-relaxed">
              Women&apos;s EU 36–41 sneakers & elevated platforms.
            </p>
            <span className="inline-flex items-center gap-1.5 pt-2 text-[11px] tracking-[0.16em] uppercase font-semibold text-burgundy group-hover:translate-x-1 transition-transform">
              <span>Explore</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="w-40 h-40 sm:w-48 sm:h-48 flex items-center justify-center shrink-0">
            <img
              src="/images/shoes/cutouts/nb-530-blush.webp"
              alt="Riva Step Footwear"
              decoding="async"
              className="max-h-full w-auto object-contain drop-shadow-[0_18px_20px_rgba(34,17,21,0.16)] group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        </Link>
      </div>
    </section>
  );
}
