"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  X,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { trackEvent } from "@/lib/analytics";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/types/store";

const SHOE_SIZE_GUIDE = [
  { eu: 36, cm: "23.0 cm" },
  { eu: 37, cm: "23.5 cm" },
  { eu: 38, cm: "24.0 cm" },
  { eu: 39, cm: "24.5 cm" },
  { eu: 40, cm: "25.5 cm" },
  { eu: 41, cm: "26.0 cm" },
];

type AccordionKey = "specs" | "details" | "delivery" | "care" | null;

export function ProductDetailClient({
  id,
  initialProduct,
}: {
  id: string;
  initialProduct?: Product;
}) {
  const {
    products,
    shipping,
    addToCart,
    toggleWishlist,
    isWishlisted,
  } = useRivaStore();

  const product =
    products.find((p) => p.id === id || p.slug === id) ?? initialProduct;

  useEffect(() => {
    if (!product) return;
    trackEvent("ViewContent", {
      content_name: product.nameEn,
      content_ids: [product.id],
      value: product.price,
    });
  }, [product?.id, product?.nameEn, product?.price, product]);

  const [selectedSize, setSelectedSize] = useState<number>(
    product?.shoeSpecs?.sizes.find((s) => s.stock > 0)?.size ?? 38
  );
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openSection, setOpenSection] = useState<AccordionKey>(null);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.active &&
          p.id !== product.id &&
          p.department === product.department
      )
      .slice(0, 4);
  }, [products, product]);

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-editorial text-3xl text-ink">Piece not found</h1>
        <Link
          href="/shop"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Boutique</span>
        </Link>
      </div>
    );
  }

  const wishlisted = isWishlisted(product.id);
  const currentVariant =
    product.department === "bags" ? "" : `EU ${selectedSize}`;

  const toggleSection = (key: Exclude<AccordionKey, null>) =>
    setOpenSection((prev) => (prev === key ? null : key));

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-6 sm:py-10 pb-28 lg:pb-14">
      {/* Minimal Breadcrumb */}
      <nav className="flex items-center gap-2 text-[11px] uppercase tracking-[0.14em] text-ink-muted mb-6 overflow-x-auto no-scrollbar">
        <Link href="/" className="hover:text-burgundy shrink-0">
          Home
        </Link>
        <span>/</span>
        <Link
          href={product.department === "bags" ? "/shop/bags" : "/shop/shoes"}
          className="hover:text-burgundy shrink-0"
        >
          {product.department === "bags" ? "Bags" : "Shoes"}
        </Link>
        <span>/</span>
        <span className="text-ink font-medium truncate">{product.nameEn}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-12 items-start">
        {/* Studio Product Image */}
        <div className="lg:col-span-5">
          <div className="relative aspect-square w-full max-w-[330px] sm:max-w-[390px] lg:max-w-[430px] mx-auto bg-studio overflow-hidden flex items-center justify-center p-7 sm:p-9">
            <img
              src={product.cutoutImage || product.images[0]}
              alt={product.nameEn}
              className="max-h-[84%] max-w-[84%] object-contain"
            />
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Save piece"
              className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center transition ${
                wishlisted
                  ? "bg-burgundy text-cream"
                  : "bg-card text-ink hover:bg-burgundy hover:text-cream"
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
            </button>
          </div>
        </div>

        {/* Info & Configurator */}
        <div className="lg:col-span-7 space-y-6">
          <div className="pb-5 border-b border-border text-center lg:text-left">
            <p className="text-[11px] uppercase tracking-[0.2em] text-gold font-medium">
              {product.brand}
            </p>

            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink mt-1.5">
              {product.nameEn}
            </h1>

            <div className="flex items-center justify-center lg:justify-start gap-3 mt-3.5 font-num">
              <span className="text-xl font-bold text-burgundy">
                {formatEGP(product.price)}
              </span>
              {product.compareAtPrice &&
                product.compareAtPrice > product.price && (
                  <>
                    <span className="text-sm line-through text-ink-muted">
                      {formatEGP(product.compareAtPrice)}
                    </span>
                    <span className="text-[10px] font-semibold tracking-wider text-burgundy bg-burgundy/10 px-1.5 py-0.5">
                      -
                      {Math.round(
                        ((product.compareAtPrice - product.price) /
                          product.compareAtPrice) *
                          100
                      )}
                      %
                    </span>
                  </>
                )}
            </div>
          </div>

          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed text-center lg:text-left">
            {product.descriptionAr}
          </p>

          {/* Shoe EU Sizes */}
          {product.department === "shoes" && product.shoeSpecs && (
            <div className="space-y-4 py-4 border-y border-border">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase tracking-wider text-ink-muted">
                  EU Size —{" "}
                  <span className="font-num text-ink font-semibold">
                    {selectedSize}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-burgundy hover:underline"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Size Guide</span>
                </button>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {product.shoeSpecs.sizes.map((s) => {
                  const disabled = s.stock <= 0;
                  const active = selectedSize === s.size;
                  return (
                    <button
                      key={s.size}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSize(s.size)}
                      className={`h-11 font-num text-sm font-semibold border transition ${
                        disabled
                          ? "bg-stone-100 text-stone-400 border-stone-200 line-through cursor-not-allowed"
                          : active
                            ? "bg-burgundy text-cream border-burgundy"
                            : "bg-card text-ink border-border hover:border-burgundy"
                      }`}
                    >
                      {s.size}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Primary CTA (Clean Single Action + Save) */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => addToCart(product, currentVariant, 1, true)}
              className="flex-1 h-12 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold flex items-center justify-center gap-2 hover:bg-burgundy-deep transition"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Bag — {formatEGP(product.price)}</span>
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Save to wishlist"
              className={`w-12 h-12 rounded-full border flex items-center justify-center shrink-0 transition ${
                wishlisted
                  ? "border-burgundy bg-burgundy text-cream"
                  : "border-border bg-card text-ink hover:border-burgundy hover:text-burgundy"
              }`}
            >
              <Heart className={`w-4.5 h-4.5 ${wishlisted ? "fill-current" : ""}`} />
            </button>
          </div>

          {/* Editorial Hairline Accordion (Specifications / Details & Craft / Delivery & Inspection / Returns & Care) */}
          <div className="divide-y divide-border border-y border-border">
            <div>
              <button
                type="button"
                onClick={() => toggleSection("specs")}
                className="w-full py-3.5 flex items-center justify-between text-xs uppercase tracking-[0.14em] font-semibold text-ink hover:text-burgundy transition"
              >
                <span>Specifications</span>
                {openSection === "specs" ? (
                  <Minus className="w-3.5 h-3.5 text-ink-muted" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-ink-muted" />
                )}
              </button>
              {openSection === "specs" && (
                <div className="pb-4 text-xs">
                  {product.department === "bags" && product.bagSpecs ? (
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Dimensions
                        </span>
                        <span className="font-num font-semibold text-ink">
                          {product.bagSpecs.dimensions}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Straps
                        </span>
                        <span className="text-ink">
                          {product.bagSpecs.strapType}
                        </span>
                      </div>
                      <div className="col-span-2">
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Material
                        </span>
                        <span className="text-ink">
                          {product.bagSpecs.material}
                        </span>
                      </div>
                      {product.bagSpecs.capacityNote && (
                        <div className="col-span-2">
                          <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                            Capacity
                          </span>
                          <span className="text-ink-muted">
                            {product.bagSpecs.capacityNote}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : product.shoeSpecs ? (
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Sole
                        </span>
                        <span className="text-ink">
                          {product.shoeSpecs.soleType}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] uppercase tracking-wider text-ink-muted block">
                          Material
                        </span>
                        <span className="text-ink">
                          {product.shoeSpecs.material}
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => toggleSection("details")}
                className="w-full py-3.5 flex items-center justify-between text-xs uppercase tracking-[0.14em] font-semibold text-ink hover:text-burgundy transition"
              >
                <span>Details &amp; Craft</span>
                {openSection === "details" ? (
                  <Minus className="w-3.5 h-3.5 text-ink-muted" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-ink-muted" />
                )}
              </button>
              {openSection === "details" && (
                <div className="pb-4 space-y-2 text-xs text-ink-muted leading-relaxed">
                  <ul className="space-y-1">
                    {product.highlightsAr.map((h) => (
                      <li key={h}>· {h}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => toggleSection("delivery")}
                className="w-full py-3.5 flex items-center justify-between text-xs uppercase tracking-[0.14em] font-semibold text-ink hover:text-burgundy transition"
              >
                <span>Delivery &amp; Inspection</span>
                {openSection === "delivery" ? (
                  <Minus className="w-3.5 h-3.5 text-ink-muted" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-ink-muted" />
                )}
              </button>
              {openSection === "delivery" && (
                <p className="pb-4 text-xs text-ink-muted leading-relaxed">
                  Delivered across Egypt within 2–4 business days. You may inspect the piece with the courier before completing payment. Complimentary delivery on orders over{" "}
                  <span className="font-num font-semibold text-ink">
                    {formatEGP(shipping.freeShippingThreshold)}
                  </span>
                  .
                </p>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => toggleSection("care")}
                className="w-full py-3.5 flex items-center justify-between text-xs uppercase tracking-[0.14em] font-semibold text-ink hover:text-burgundy transition"
              >
                <span>Returns &amp; Care</span>
                {openSection === "care" ? (
                  <Minus className="w-3.5 h-3.5 text-ink-muted" />
                ) : (
                  <Plus className="w-3.5 h-3.5 text-ink-muted" />
                )}
              </button>
              {openSection === "care" && (
                <p className="pb-4 text-xs text-ink-muted leading-relaxed">
                  14-day easy size or piece exchange in unused condition with original packaging. Wipe gently with a soft dry cloth and store away from direct heat.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-16 pt-10 border-t border-border">
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-ink mb-6">
            You May Also Like
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}

      {/* Size Guide Modal */}
      {sizeGuideOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/50 backdrop-blur-xs">
          <div className="bg-cream border border-border max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-editorial text-2xl font-semibold text-ink">
                Women&apos;s EU Size Guide
              </h3>
              <button
                type="button"
                onClick={() => setSizeGuideOpen(false)}
                className="w-8 h-8 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <table className="w-full text-xs text-center border border-border">
              <thead className="bg-burgundy text-cream">
                <tr>
                  <th className="py-2.5">EU Size</th>
                  <th className="py-2.5">Foot Length</th>
                </tr>
              </thead>
              <tbody className="bg-card divide-y divide-border">
                {SHOE_SIZE_GUIDE.map((row) => (
                  <tr key={row.eu}>
                    <td className="py-2.5 font-num font-bold">{row.eu}</td>
                    <td className="py-2.5 font-num">{row.cm}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
