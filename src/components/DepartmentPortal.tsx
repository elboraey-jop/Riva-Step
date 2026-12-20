"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";

export function DepartmentPortal() {
  const { products } = useRivaStore();

  const activeBags = products
    .filter((p) => p.active && p.department === "bags")
    .sort((a, b) => a.shopOrder - b.shopOrder);
  const featuredBag =
    activeBags.find((p) => p.shopOrder === 7) ??
    activeBags[6] ??
    activeBags.find((p) => p.cutoutImage) ??
    activeBags[0];
  const activeShoes = products
    .filter((p) => p.active && p.department === "shoes")
    .sort((a, b) => a.shopOrder - b.shopOrder);
  const featuredShoe =
    activeShoes.find((p) => p.shopOrder === 60) ??
    activeShoes[59] ??
    activeShoes.find((p) => p.cutoutImage) ??
    activeShoes[0];

  const shoeHasCutout = Boolean(featuredShoe?.cutoutImage);
  const bagImg = featuredBag ? featuredBag.cutoutImage || featuredBag.images[0] : "";
  const shoeImg = featuredShoe ? featuredShoe.cutoutImage || featuredShoe.images[0] : "";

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

          {bagImg && (
            <div className="relative w-36 h-44 sm:w-44 sm:h-52 flex items-center justify-center shrink-0">
              <Image
                src={bagImg}
                alt={featuredBag?.nameEn || "Riva Step Handbags"}
                fill
                sizes="(max-width: 640px) 144px, 176px"
                unoptimized={
                  !bagImg.startsWith("/") && !bagImg.includes("res.cloudinary.com")
                }
                className="object-contain drop-shadow-[0_18px_22px_rgba(0,0,0,0.35)] group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          )}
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

          {shoeImg && (
            <div className="relative w-44 h-44 sm:w-56 sm:h-52 flex items-center justify-center shrink-0">
              <Image
                src={shoeImg}
                alt={featuredShoe?.nameEn || "Riva Step Footwear"}
                fill
                sizes="(max-width: 640px) 176px, 224px"
                unoptimized={
                  !shoeImg.startsWith("/") && !shoeImg.includes("res.cloudinary.com")
                }
                className={`object-contain transition-transform duration-300 ${
                  shoeHasCutout
                    ? "drop-shadow-[0_18px_20px_rgba(34,17,21,0.16)] scale-105 group-hover:scale-110"
                    : "mix-blend-multiply scale-[1.22] group-hover:scale-[1.28]"
                }`}
              />
            </div>
          )}
        </Link>
      </div>
    </section>
  );
}
