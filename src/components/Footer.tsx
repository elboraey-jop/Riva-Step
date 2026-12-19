"use client";

import React from "react";
import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { RivaLogo } from "@/components/RivaLogo";
import { useRivaStore } from "@/context/RivaStoreContext";

export function Footer() {
  const { settings } = useRivaStore();

  return (
    <footer className="w-full bg-burgundy-deep text-cream border-t border-gold/20 pt-10 pb-22 lg:pt-14 lg:pb-12 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10">
        {/* Brand */}
        <div className="md:col-span-5 space-y-3.5">
          <RivaLogo variant="cream" />
          <p className="text-xs sm:text-sm text-cream/75 leading-relaxed max-w-sm">
            Curated women&apos;s handbags and footwear delivered across Egypt within 2–4 business days with full inspection before payment.
          </p>
          <p className="font-editorial italic text-xs tracking-[0.26em] text-gold-light uppercase">
            {settings.taglineEn}
          </p>

          <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-cream/85">
            <a
              href={`https://wa.me/${settings.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-gold-light transition"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </a>
            <a
              href={settings.instagram}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-gold-light transition"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="w-3.5 h-3.5"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span>Instagram</span>
            </a>
            <a
              href={settings.tiktok}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 hover:text-gold-light transition"
            >
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
                className="w-3.5 h-3.5"
              >
                <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
              </svg>
              <span>TikTok</span>
            </a>
          </div>
        </div>

        {/* Link Columns Side-by-Side on Mobile */}
        <div className="md:col-span-7 grid grid-cols-2 gap-6 sm:gap-10">
          <div className="space-y-3 text-xs">
            <h4 className="tracking-[0.18em] uppercase text-gold-light font-semibold">
              Boutique
            </h4>
            <ul className="space-y-2 text-cream/75">
              <li>
                <Link href="/shop/bags" className="hover:text-cream transition">
                  Handbags
                </Link>
              </li>
              <li>
                <Link href="/shop/shoes" className="hover:text-cream transition">
                  Footwear
                </Link>
              </li>
              <li>
                <Link href="/shop" className="hover:text-cream transition">
                  Shop All
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-cream transition">
                  Track Order
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-cream transition">
                  Saved Pieces
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 text-xs">
            <h4 className="tracking-[0.18em] uppercase text-gold-light font-semibold">
              Client Care
            </h4>
            <ul className="space-y-2 text-cream/75">
              <li>
                <Link href="/about" className="hover:text-cream transition">
                  The Atelier Story
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-cream transition">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-cream transition">
                  Returns &amp; Exchange
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-cream transition">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-cream transition">
                  Terms of Service
                </Link>
              </li>
            </ul>

            <div className="pt-2.5 mt-2.5 border-t border-cream/15 flex items-center gap-2 text-xs text-cream/80 font-num">
              <Phone className="w-3.5 h-3.5 text-gold-light shrink-0" />
              <span>{settings.phone}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-8 mt-8 pt-4 border-t border-cream/15 flex items-center justify-center text-center text-[11px] text-cream/60">
        <p>© 2026 Riva Step. Online Women&apos;s Boutique — Egypt.</p>
      </div>
    </footer>
  );
}
