import React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowRight, MessageCircle } from "lucide-react";

export interface LegalSection {
  icon: LucideIcon;
  title: string;
  body: React.ReactNode;
}

interface LegalPageLayoutProps {
  eyebrow: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  footnote?: string;
}

export function LegalPageLayout({
  eyebrow,
  title,
  intro,
  sections,
  footnote,
}: LegalPageLayoutProps) {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-8 sm:space-y-10">
      {/* Hero */}
      <div className="relative overflow-hidden bg-burgundy text-cream px-6 sm:px-12 py-12 sm:py-16 text-center space-y-3">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold-light/70 to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full border border-gold-light/15"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-20 w-56 h-56 rounded-full border border-gold-light/10"
        />
        <p className="text-[10px] sm:text-[11px] tracking-[0.3em] uppercase text-gold-light font-semibold">
          {eyebrow}
        </p>
        <h1 className="font-editorial text-3xl sm:text-5xl font-semibold leading-tight">
          {title}
        </h1>
        <span
          aria-hidden="true"
          className="block w-12 h-px bg-gold-light/70 mx-auto"
        />
        <p className="text-xs sm:text-sm text-cream/80 max-w-xl mx-auto leading-relaxed">
          {intro}
        </p>
      </div>

      {/* Sections */}
      <div className="space-y-3.5 sm:space-y-4">
        {sections.map((section, index) => {
          const Icon = section.icon;
          return (
            <section
              key={section.title}
              className="group relative flex items-start gap-4 sm:gap-5 p-5 sm:p-6 bg-card border border-border hover:border-burgundy/40 transition"
            >
              <span
                aria-hidden="true"
                className="absolute right-0 top-0 bottom-0 w-[3px] bg-gold/0 group-hover:bg-gold/70 transition"
              />
              <div className="flex flex-col items-center gap-2 shrink-0">
                <span className="flex items-center justify-center w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-blush/70 text-burgundy">
                  <Icon className="w-5 h-5 stroke-[1.6]" />
                </span>
                <span className="font-num text-[10px] tracking-[0.18em] text-gold font-semibold">
                  {String(index + 1).padStart(2, "0")}
                </span>
              </div>
              <div className="space-y-1.5 min-w-0">
                <h2 className="font-editorial text-lg sm:text-2xl font-semibold text-ink leading-snug">
                  {section.title}
                </h2>
                <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
                  {section.body}
                </p>
              </div>
            </section>
          );
        })}
      </div>

      {/* Footnote + CTA */}
      <div className="p-6 sm:p-8 bg-cream-deep/60 border border-border text-center space-y-4">
        {footnote && (
          <p className="text-[11px] sm:text-xs text-ink-muted leading-relaxed max-w-xl mx-auto">
            {footnote}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-burgundy text-cream text-[11px] uppercase tracking-[0.14em] font-semibold hover:bg-burgundy-deep transition"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>Contact Client Care</span>
          </Link>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full border border-burgundy text-burgundy text-[11px] uppercase tracking-[0.14em] font-semibold hover:bg-burgundy hover:text-cream transition"
          >
            <span>Continue Shopping</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
