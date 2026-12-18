"use client";

import React from "react";
import { Phone, Printer, X } from "lucide-react";
import type { Order } from "@/types/store";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";

export function WaybillPrintModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  const { settings } = useRivaStore();

  if (!order) return null;

  const remainingCod = Math.max(0, order.total - order.depositPaid);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-ink/60 backdrop-blur-xs">
      <div className="bg-cream rounded-3xl border border-border max-w-xl w-full p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between no-print">
          <h3 className="text-base font-extrabold text-burgundy">
            معاينة بوليصة شحن Riva Step
          </h3>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 rounded-full bg-burgundy text-cream text-xs font-bold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-cream-deep flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Authentic Burgundy & Cream Waybill styled after خد من دا الالوان.jpg */}
        <div className="print-only-waybill rounded-2xl bg-[#FAF5F0] border-2 border-[#6B0F24] p-5 sm:p-6 text-[#6B0F24] space-y-4">
          <div className="text-center space-y-1">
            <h2 className="font-editorial italic text-4xl font-bold leading-none text-[#6B0F24]">
              Riva Step
            </h2>
            <div className="flex items-center justify-center gap-3">
              <span className="h-[1.5px] flex-1 bg-[#6B0F24]/60" />
              <span className="text-[10px] tracking-[0.26em] font-bold uppercase">
                {settings.taglineEn}
              </span>
              <span className="h-[1.5px] flex-1 bg-[#6B0F24]/60" />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex-1 bg-[#6B0F24] text-[#FAF5F0] rounded-xl py-2 px-3 text-center text-xs sm:text-sm font-bold">
              برجاء التنسيق مع العميل قبل تسليم الأوردر | Riva Step
            </div>
            <div className="border-2 border-[#6B0F24] rounded-xl px-3 py-1.5 text-xs font-num font-extrabold bg-white">
              {order.id}
            </div>
          </div>

          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-baseline gap-2 border-b border-dotted border-[#6B0F24]/50 pb-1.5">
              <span className="font-extrabold shrink-0">الإسم :</span>
              <span className="font-bold text-ink">{order.customerName}</span>
            </div>

            <div className="flex items-baseline gap-2 border-b border-dotted border-[#6B0F24]/50 pb-1.5">
              <span className="font-extrabold shrink-0">العنوان :</span>
              <span className="font-semibold text-ink">
                {order.governorate} — {order.city}، {order.address}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <div className="border border-[#6B0F24] bg-white rounded-lg px-3 py-2 flex items-center justify-between">
                <span className="font-extrabold">رقم التليفون :</span>
                <span className="font-num font-bold text-ink" dir="ltr">
                  {order.customerPhone}
                </span>
              </div>

              <div className="border border-[#6B0F24] bg-white rounded-lg px-3 py-2 flex items-center justify-between">
                <span className="font-extrabold">المبلغ المطلوب :</span>
                <span
                  dir="ltr"
                  className="font-num font-extrabold text-[#6B0F24]"
                >
                  {formatEGP(remainingCod)}
                </span>
              </div>
            </div>

            <div className="p-2.5 rounded-xl bg-white/80 border border-[#6B0F24]/25 text-[11px] text-ink">
              <span className="font-bold text-[#6B0F24]">المحتويات: </span>
              {order.items
                .map((it) =>
                  it.variantLabel
                    ? `${it.nameAr} (${it.variantLabel}) × ${it.qty}`
                    : `${it.nameAr} × ${it.qty}`
                )
                .join(" • ")}
            </div>
          </div>

          <div className="pt-3 border-t border-[#6B0F24]/50 flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
            <span>اسم المرسل : Riva Step</span>
            <span className="flex items-center gap-1.5 font-num" dir="ltr">
              <Phone className="w-3.5 h-3.5" />
              <span>{settings.phone}</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
