"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  Ruler,
  ShoppingBag,
  X,
  ZoomIn,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { decodeSlugParam } from "@/lib/slug";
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

  const decodedId = decodeSlugParam(id);
  const lowerId = decodedId.toLowerCase();
  const product =
    products.find(
      (p) =>
        p.slug?.toLowerCase() === lowerId ||
        p.id === decodedId ||
        p.id.toLowerCase() === lowerId
    ) ?? initialProduct;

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
  const [activeIdx, setActiveIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [prevProductId, setPrevProductId] = useState<string | undefined>(
    product?.id
  );

  if (product?.id !== prevProductId) {
    setPrevProductId(product?.id);
    setActiveIdx(0);
    setZoomOpen(false);
  }

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const seen = new Set<string>();
    const list: string[] = [];
    for (const raw of product.images || []) {
      const url = raw?.trim();
      if (!url || seen.has(url)) continue;
      seen.add(url);
      list.push(url);
    }
    if (list.length === 0 && product.cutoutImage?.trim()) {
      list.push(product.cutoutImage.trim());
    }
    return list;
  }, [product]);

  const safeIdx = galleryImages.length > 0 ? Math.min(activeIdx, galleryImages.length - 1) : 0;
  const activeImage = galleryImages[safeIdx] || "";

  const goPrevImage = useCallback(() => {
    if (galleryImages.length <= 1) return;
    setActiveIdx((i) => (i - 1 + galleryImages.length) % galleryImages.length);
  }, [galleryImages.length]);

  const goNextImage = useCallback(() => {
    if (galleryImages.length <= 1) return;
    setActiveIdx((i) => (i + 1) % galleryImages.length);
  }, [galleryImages.length]);

  useEffect(() => {
    if (!zoomOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomOpen(false);
      else if (e.key === "ArrowLeft") goPrevImage();
      else if (e.key === "ArrowRight") goNextImage();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomOpen, goPrevImage, goNextImage]);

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

  const availableShoeSizes =
    product.shoeSpecs?.sizes.filter((s) => s.stock > 0) ?? [];
  const isOutOfStock =
    product.department === "shoes"
      ? availableShoeSizes.length === 0 || product.stock <= 0
      : product.stock <= 0;
  const selectedSizeAvailable =
    product.department !== "shoes" ||
    Boolean(
      product.shoeSpecs?.sizes.some(
        (s) => s.size === selectedSize && s.stock > 0
      )
    );
  const canAddToBag = !isOutOfStock && selectedSizeAvailable;

  const isExternalUnopt = (src: string) =>
    !src.startsWith("/") && !src.includes("res.cloudinary.com");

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
        {/* Studio Product Gallery */}
        <div className="lg:col-span-5 space-y-3">
          <div className="relative aspect-[4/5] w-full max-w-[330px] sm:max-w-[390px] lg:max-w-[430px] mx-auto bg-studio overflow-hidden group">
            {activeImage && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label={`Zoom ${product.nameEn}`}
                className="relative block w-full h-full cursor-zoom-in"
              >
                <Image
                  src={activeImage}
                  alt={product.nameEn}
                  fill
                  priority
                  sizes="(max-width: 1024px) 90vw, 430px"
                  unoptimized={isExternalUnopt(activeImage)}
                  className={`object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                    isOutOfStock ? "opacity-75" : ""
                  }`}
                />
              </button>
            )}

            {isOutOfStock && (
              <span className="absolute top-3.5 left-3.5 px-2.5 py-1 bg-ink/85 text-cream text-[10px] uppercase tracking-[0.12em] font-semibold pointer-events-none">
                Out of Stock
              </span>
            )}

            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              aria-label="Save piece"
              className={`absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center transition z-10 ${
                wishlisted
                  ? "bg-burgundy text-cream"
                  : "bg-card text-ink hover:bg-burgundy hover:text-cream"
              }`}
            >
              <Heart className={`w-4 h-4 ${wishlisted ? "fill-current" : ""}`} />
            </button>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goPrevImage();
                  }}
                  aria-label="Previous image"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-cream/90 border border-border/70 flex items-center justify-center text-ink hover:bg-burgundy hover:text-cream transition z-10"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    goNextImage();
                  }}
                  aria-label="Next image"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-cream/90 border border-border/70 flex items-center justify-center text-ink hover:bg-burgundy hover:text-cream transition z-10"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </>
            )}

            {activeImage && (
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Open zoom view"
                className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-cream/90 border border-border/70 flex items-center justify-center text-ink-muted hover:text-burgundy hover:border-burgundy transition z-10"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex items-center justify-center gap-2 overflow-x-auto no-scrollbar max-w-[330px] sm:max-w-[390px] lg:max-w-[430px] mx-auto pt-1">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={imgUrl}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-label={`View image ${idx + 1}`}
                  className={`relative w-16 h-20 shrink-0 bg-studio overflow-hidden border-2 transition ${
                    idx === safeIdx
                      ? "border-burgundy"
                      : "border-border hover:border-burgundy/50"
                  }`}
                >
                  <Image
                    src={imgUrl}
                    alt={`${product.nameEn} view ${idx + 1}`}
                    fill
                    sizes="64px"
                    unoptimized={isExternalUnopt(imgUrl)}
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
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
              disabled={!canAddToBag}
              onClick={() => {
                if (!canAddToBag) return;
                addToCart(product, currentVariant, 1, true);
              }}
              className={`flex-1 h-12 rounded-full text-xs uppercase tracking-[0.14em] font-semibold flex items-center justify-center gap-2 transition ${
                canAddToBag
                  ? "bg-burgundy text-cream hover:bg-burgundy-deep"
                  : "bg-stone-300 text-stone-600 cursor-not-allowed"
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>
                {isOutOfStock
                  ? "Out of Stock"
                  : !selectedSizeAvailable
                    ? "Select Available Size"
                    : `Add to Bag — ${formatEGP(product.price)}`}
              </span>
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
            {product.department === "bags" && product.bagSpecs && (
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
                  </div>
                )}
              </div>
            )}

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

      {/* Fullscreen Zoom Lightbox */}
      {zoomOpen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${product.nameEn} zoom view`}
          onClick={() => setZoomOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/92 backdrop-blur-sm p-4 sm:p-8"
        >
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Close zoom view"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-cream/15 hover:bg-cream/25 text-cream flex items-center justify-center transition z-20"
          >
            <X className="w-5 h-5" />
          </button>

          {galleryImages.length > 1 && (
            <>
              <span className="absolute top-5 left-5 text-xs font-num text-cream/85 tracking-widest z-20">
                {safeIdx + 1} / {galleryImages.length}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrevImage();
                }}
                aria-label="Previous image"
                className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-cream/15 hover:bg-cream/25 text-cream flex items-center justify-center transition z-20"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goNextImage();
                }}
                aria-label="Next image"
                className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-cream/15 hover:bg-cream/25 text-cream flex items-center justify-center transition z-20"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </>
          )}

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-3xl h-[80vh]"
          >
            <Image
              src={activeImage}
              alt={`${product.nameEn} enlarged view ${safeIdx + 1}`}
              fill
              sizes="95vw"
              unoptimized={isExternalUnopt(activeImage)}
              className="object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
