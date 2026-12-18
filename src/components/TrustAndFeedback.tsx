"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

const CLIENT_REVIEWS = [
  {
    quote:
      "The burgundy crescent looks even richer in person — structured leather, clean gold hardware, and two practical straps.",
    name: "Salma T.",
    city: "Cairo",
    piece: "Riva Crescent Wine",
    href: "/shop/bag-riva-crescent-burgundy",
    image: "/images/bags/bag-burgundy-crescent.jpg",
  },
  {
    quote:
      "Featherlight on long days and true to size. Inspecting the pair at the door before paying made ordering effortless.",
    name: "Nada A.",
    city: "Sheikh Zayed",
    piece: "New Balance 530 Blush",
    href: "/shop/shoe-nb-530-blush",
    image: "/images/shoes/nb-530-blush.webp",
  },
  {
    quote:
      "Arrived in three days with pristine packaging and zero creases. Easily my go-to online boutique in Egypt.",
    name: "Malak H.",
    city: "Alexandria",
    piece: "Ivory Quilted Chain",
    href: "/shop/bag-ivory-quilted",
    image: "/images/bags/bag-ivory-quilted.jpg",
  },
];

function ReviewCard({
  review,
}: {
  review: (typeof CLIENT_REVIEWS)[number];
}) {
  return (
    <article className="bg-card border border-border/90 p-5 sm:p-6 flex flex-col justify-between gap-5 h-full text-center">
      <div className="space-y-3.5 flex flex-col items-center">
        <div className="flex items-center gap-0.5 text-gold" aria-label="5 out of 5 stars">
          {Array.from({ length: 5 }).map((_, i) => (
            <Star key={i} className="w-3.5 h-3.5 fill-current" />
          ))}
        </div>

        <p className="text-xs sm:text-sm text-ink leading-relaxed max-w-sm">
          &ldquo;{review.quote}&rdquo;
        </p>
      </div>

      <Link
        href={review.href}
        className="pt-3.5 border-t border-border/70 flex items-center justify-center gap-3 group"
      >
        <img
          src={review.image}
          alt={review.piece}
          className="w-10 h-12 object-cover bg-studio shrink-0"
        />
        <div className="min-w-0 text-left">
          <p className="text-xs font-semibold text-ink">
            {review.name}{" "}
            <span className="font-normal text-ink-muted">· {review.city}</span>
          </p>
          <p className="text-[11px] text-burgundy font-medium truncate group-hover:underline">
            {review.piece}
          </p>
        </div>
      </Link>
    </article>
  );
}

export function TrustAndFeedback() {
  const [noteIdx, setNoteIdx] = useState(0);

  const prevNote = () =>
    setNoteIdx((i) => (i - 1 + CLIENT_REVIEWS.length) % CLIENT_REVIEWS.length);
  const nextNote = () =>
    setNoteIdx((i) => (i + 1) % CLIENT_REVIEWS.length);

  const current = CLIENT_REVIEWS[noteIdx];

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
            <span className="font-num font-bold text-ink">4.9 / 5</span>
          </div>
        </div>

        {/* Mobile Single-Card Swipeable Review */}
        <div className="md:hidden overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.name}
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
              <ReviewCard review={current} />
            </motion.div>
          </AnimatePresence>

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
              {CLIENT_REVIEWS.map((n, i) => (
                <button
                  key={n.name}
                  type="button"
                  aria-label={`Review ${i + 1}`}
                  onClick={() => setNoteIdx(i)}
                  className={`h-[2px] transition-all ${
                    i === noteIdx ? "w-6 bg-burgundy" : "w-3 bg-border"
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
        </div>

        {/* Desktop 3-Column Reviews Grid */}
        <div className="hidden md:grid md:grid-cols-3 gap-5">
          {CLIENT_REVIEWS.map((r) => (
            <ReviewCard key={r.name} review={r} />
          ))}
        </div>
      </div>
    </section>
  );
}
