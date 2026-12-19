"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { getProductHref } from "@/lib/slug";
import type { CustomerReview, Product } from "@/types/store";

function ReviewCard({
  review,
  matchedProduct,
}: {
  review: CustomerReview;
  matchedProduct?: Product;
}) {
  const starCount = Math.max(1, Math.min(5, Math.round(review.rating || 5)));

  const authorBlock = (
    <div className="pt-3.5 border-t border-border/70 flex items-center justify-center gap-3 group">
      {matchedProduct?.images[0] && (
        <Image
          src={matchedProduct.images[0]}
          alt={review.piece}
          width={40}
          height={48}
          unoptimized={
            !matchedProduct.images[0].startsWith("/") &&
            !matchedProduct.images[0].includes("res.cloudinary.com")
          }
          className="w-10 h-12 object-cover bg-studio shrink-0"
        />
      )}
      <div className="min-w-0 text-left">
        <p className="text-xs font-semibold text-ink">{review.name}</p>
        <p className="text-[11px] text-burgundy font-medium truncate group-hover:underline">
          {review.piece}
        </p>
      </div>
    </div>
  );

  return (
    <article className="bg-card border border-border/90 p-5 sm:p-6 flex flex-col justify-between gap-5 h-full text-center">
      <div className="space-y-3.5 flex flex-col items-center">
        <div
          className="flex items-center gap-0.5 text-gold"
          aria-label={`${starCount} out of 5 stars`}
        >
          {Array.from({ length: starCount }).map((_, i) => (
            <Star key={i} className="w-3.5 h-3.5 fill-current" />
          ))}
        </div>

        <p className="text-xs sm:text-sm text-ink leading-relaxed max-w-sm">
          &ldquo;{review.quote}&rdquo;
        </p>
      </div>

      {matchedProduct ? (
        <Link href={getProductHref(matchedProduct)}>{authorBlock}</Link>
      ) : (
        authorBlock
      )}
    </article>
  );
}

export function TrustAndFeedback() {
  const { reviews, products } = useRivaStore();
  const [noteIdx, setNoteIdx] = useState(0);

  const visibleReviews = reviews.filter((r) => r.active);
  if (visibleReviews.length === 0) return null;
  const activeReviews = visibleReviews;

  const avgRating = (
    activeReviews.reduce((acc, r) => acc + (r.rating || 5), 0) /
    activeReviews.length
  ).toFixed(1);

  const safeIdx = noteIdx % activeReviews.length;
  const current = activeReviews[safeIdx];

  const findProduct = (pieceName: string) =>
    products.find(
      (p) => p.nameEn.toLowerCase() === pieceName.trim().toLowerCase()
    );

  const prevNote = () =>
    setNoteIdx((i) => (i - 1 + activeReviews.length) % activeReviews.length);
  const nextNote = () => setNoteIdx((i) => (i + 1) % activeReviews.length);

  return (
    <section className="w-full bg-cream-deep/65 border-t border-border/80 py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Centered Reviews Header */}
        <div className="flex flex-col items-center text-center gap-2 mb-7 sm:mb-10">
          <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink">
            Client Reviews
          </h2>
          <div className="flex items-center justify-center gap-2 text-xs pt-0.5">
            <div className="flex items-center gap-0.5 text-gold">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="w-3.5 h-3.5 fill-current" />
              ))}
            </div>
            <span className="font-num font-bold text-ink">{avgRating} / 5</span>
          </div>
        </div>

        {/* Mobile Single-Card Swipeable Review */}
        <div className="md:hidden overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.18}
              onDragEnd={(_, info) => {
                if (info.offset.x > 40) prevNote();
                else if (info.offset.x < -40) nextNote();
              }}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
              className="cursor-grab active:cursor-grabbing"
            >
              <ReviewCard
                review={current}
                matchedProduct={findProduct(current.piece)}
              />
            </motion.div>
          </AnimatePresence>

          {activeReviews.length > 1 && (
            <div className="flex items-center justify-center gap-4 mt-4">
              <button
                type="button"
                onClick={prevNote}
                aria-label="Previous review"
                className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center text-ink hover:text-burgundy"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-1.5">
                {activeReviews.map((n, i) => (
                  <button
                    key={n.id}
                    type="button"
                    aria-label={`Review ${i + 1}`}
                    onClick={() => setNoteIdx(i)}
                    className={`h-[2px] transition-all ${
                      i === safeIdx ? "w-6 bg-burgundy" : "w-3 bg-border"
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={nextNote}
                aria-label="Next review"
                className="w-8 h-8 rounded-full bg-card border border-border flex items-center justify-center text-ink hover:text-burgundy"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Desktop 3-Column Reviews Grid */}
        <div className="hidden md:grid md:grid-cols-3 gap-5">
          {activeReviews.slice(0, 6).map((r) => (
            <ReviewCard
              key={r.id}
              review={r}
              matchedProduct={findProduct(r.piece)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
