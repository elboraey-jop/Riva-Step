"use client";

import React from "react";
import { MerchandisingPanel } from "@/components/admin/MerchandisingPanel";

export default function AdminMerchandisingPage() {
  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-border">
        <p className="text-[11px] text-gold font-medium">تنسيق الواجهة</p>
        <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
          الترتيب وأماكن العرض
        </h1>
      </div>
      <MerchandisingPanel />
    </div>
  );
}
