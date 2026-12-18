"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/types/store";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";

interface ProductCardProps {
  product: Product;
  darkSurface?: boolean;
}

export function ProductCard({ product, darkSurface = false }: ProductCardProps) {
  const { isWishlisted, toggleWishlist, addToCart } = useRivaStore();
  const [sizePopover, setSizePopover] = useState(false);

  const wishlisted = isWishlisted(product.id);
  const availableSizes =
    product.shoeSpecs?.sizes.filter((s) => s.stock > 0) ?? [];
  const hasDiscount = Boolean(
    product.compareAtPrice && product.compareAtPrice > product.price
  );
  const discountPercent = hasDiscount
    ? Math.round(
        ((product.compareAtPrice! - product.price) / product.compareAtPrice!) *
          100
      )
    : 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (product.department === "bags") {
      addToCart(product, "", 1, true);
    } else {
      setSizePopover((prev) => !prev);
    }
  };

  return (
    <div
      className={`group flex flex-col ${
        darkSurface ? "text-cream" : "text-ink"
      }`}
    >
      {/* Clean 4:5 Studio Image Frame */}
      <div className="relative aspect-[4/5] bg-studio overflow-hidden">
        <Link href={`/shop/${product.id}`} className="block w-full h-full">
          <img
            src={product.images[0]}
            alt={product.nameEn}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500 ease-out"
          />
        </Link>

        {hasDiscount && (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 bg-burgundy text-cream text-[10px] font-num tracking-[0.08em] font-semibold pointer-events-none">
            -{discountPercent}%
          </span>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(product.id);
          }}
          aria-label="Save piece"
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition ${
            wishlisted
              ? "bg-burgundy text-cream"
              : "bg-cream/85 text-ink hover:bg-burgundy hover:text-cream"
          }`}
        >
          <Heart className={`w-3.5 h-3.5 ${wishlisted ? "fill-current" : ""}`} />
        </button>

        <button
          type="button"
          onClick={handleQuickAdd}
          aria-label="Quick add"
          className="absolute bottom-2.5 right-2.5 h-8 px-3 rounded-full bg-cream/92 text-ink hover:bg-burgundy hover:text-cream text-[11px] font-medium tracking-wide flex items-center gap-1.5 opacity-95 lg:opacity-0 lg:group-hover:opacity-100 transition"
        >
          <ShoppingBag className="w-3 h-3" />
          <span>{product.department === "shoes" ? "Size" : "Add"}</span>
        </button>

        {product.department === "shoes" && sizePopover && (
          <div
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            className="absolute inset-x-2 bottom-2 p-2 bg-cream/95 backdrop-blur-md border border-border shadow-lg z-10"
          >
            <div className="grid grid-cols-3 gap-1">
              {availableSizes.map((s) => (
                <button
                  key={s.size}
                  type="button"
                  onClick={() => {
                    addToCart(product, `EU ${s.size}`, 1, true);
                    setSizePopover(false);
                  }}
                  className="py-1 bg-card border border-border hover:bg-burgundy hover:text-cream text-[11px] font-num font-semibold text-ink transition"
                >
                  {s.size}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Minimal 2-Line Centered Editorial Caption */}
      <div className="pt-2.5 text-center">
        <Link href={`/shop/${product.id}`}>
          <h3
            className={`text-xs sm:text-sm font-medium truncate transition-colors ${
              darkSurface
                ? "text-cream group-hover:text-gold-light"
                : "text-ink group-hover:text-burgundy"
            }`}
          >
            {product.nameEn}
          </h3>
        </Link>
        <div className="mt-0.5 flex items-center justify-center gap-2 text-xs font-num">
          <span
            className={
              darkSurface
                ? "text-gold-light font-medium"
                : "text-burgundy font-semibold"
            }
          >
            {formatEGP(product.price)}
          </span>
          {hasDiscount && (
            <span
              className={`text-[11px] line-through ${
                darkSurface ? "text-cream/45" : "text-ink-muted/75"
              }`}
            >
              {formatEGP(product.compareAtPrice!)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
