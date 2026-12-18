"use client";

import React from "react";
import Link from "next/link";
import { Award, HeartHandshake, ShieldCheck, Truck } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";

export default function AboutPage() {
  const { settings } = useRivaStore();

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-8 py-10 sm:py-16 space-y-12">
      <div className="bg-burgundy text-cream p-8 sm:p-14 text-center space-y-3">
        <span className="text-[11px] tracking-[0.28em] uppercase text-gold-light block">
          {settings.taglineEn}
        </span>
        <h1 className="font-editorial text-4xl sm:text-6xl font-semibold">
          The Riva Step Story
        </h1>
        <p className="text-xs sm:text-sm text-cream/80 max-w-xl mx-auto leading-relaxed">
          An Egyptian online boutique curating elevated women&apos;s handbags and footwear designed for everyday poise and comfort.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="p-6 bg-card border border-border space-y-2.5">
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Online-Only Focus
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Operating purely online lets us invest directly into craftsmanship, refined packaging, and fast doorstep delivery across every governorate in Egypt.
          </p>
        </div>

        <div className="p-6 bg-card border border-border space-y-2.5">
          <div className="flex items-center gap-2 text-burgundy">
            <Award className="w-4 h-4" />
            <span className="text-xs uppercase tracking-wider font-semibold">
              Quality Standard
            </span>
          </div>
          <h2 className="font-editorial text-2xl font-semibold text-ink">
            Hand-Inspected Pieces
          </h2>
          <p className="text-xs sm:text-sm text-ink-muted leading-relaxed">
            Every handbag stitch, champagne-gold clasp, and cushioned sneaker sole is inspected before dispatch so you can check your parcel at the door with confidence.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-y border-border">
        {[
          { icon: Truck, title: "2–4 Days Delivery", desc: "Across all Egyptian governorates" },
          { icon: ShieldCheck, title: "Inspect First", desc: "Verify quality before payment" },
          { icon: HeartHandshake, title: "Direct Styling Care", desc: "Sizing & color help on WhatsApp" },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="space-y-1.5">
              <Icon className="w-5 h-5 text-burgundy stroke-[1.6]" />
              <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
              <p className="text-xs text-ink-muted">{item.desc}</p>
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <Link
          href="/shop"
          className="inline-flex px-8 py-3.5 rounded-full bg-burgundy text-cream text-xs uppercase tracking-[0.14em] font-semibold hover:bg-burgundy-deep transition"
        >
          Explore the Boutique
        </Link>
      </div>
    </div>
  );
}
