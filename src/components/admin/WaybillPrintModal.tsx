"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Download, Loader2, Printer, Share2, X } from "lucide-react";
import type { Order, PaymentMethod } from "@/types/store";
import { useRivaStore } from "@/context/RivaStoreContext";
import { RivaLogo } from "@/components/RivaLogo";
import { formatEGP } from "@/data/seed";
import { getGovernorateEnFromAr } from "@/lib/locations";

const PAYMENT_LABELS_EN: Record<PaymentMethod, string> = {
  cod: "Cash on Delivery",
  instapay: "InstaPay Transfer",
  wallet: "Mobile Wallet",
};

function triggerDownload(urlOrBlob: string | Blob, filename: string) {
  const isBlob = urlOrBlob instanceof Blob;
  const href = isBlob ? URL.createObjectURL(urlOrBlob) : urlOrBlob;
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  if (isBlob) {
    setTimeout(() => URL.revokeObjectURL(href), 15000);
  }
}

export function WaybillPrintModal({
  order,
  onClose,
}: {
  order: Order | null;
  onClose: () => void;
}) {
  const { settings, showToast } = useRivaStore();
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [exporting, setExporting] = useState<"png" | "share" | null>(null);
  const [inlineImages, setInlineImages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!order) return;
    let cancelled = false;
    const urls = Array.from(
      new Set(order.items.map((it) => it.image).filter(Boolean))
    );

    const loadAll = async () => {
      const entries: Array<[string, string]> = [];
      for (const url of urls) {
        if (url.startsWith("data:")) {
          entries.push([url, url]);
          continue;
        }
        try {
          const res = await fetch(url, { mode: "cors", credentials: "omit" });
          if (!res.ok) continue;
          const blob = await res.blob();
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ""));
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          if (dataUrl) entries.push([url, dataUrl]);
        } catch {
          // keep original URL fallback
        }
      }
      if (!cancelled && entries.length > 0) {
        setInlineImages(Object.fromEntries(entries));
      }
    };

    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [order]);

  if (!order) return null;

  const remainingCod = Math.max(0, order.total - (order.depositPaid || 0));
  const formattedDate = new Date(order.createdAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const govEn = getGovernorateEnFromAr(order.governorate);

  const handleDownloadPng = async () => {
    if (!invoiceRef.current || exporting) return;
    setExporting("png");
    try {
      const { toPng } = await import("html-to-image");
      const dataUrl = await toPng(invoiceRef.current, {
        quality: 0.98,
        pixelRatio: 2.5,
        cacheBust: true,
        backgroundColor: "#FAF5F0",
      });
      triggerDownload(dataUrl, `RivaStep-Invoice-${order.id}.png`);
      showToast("تم حفظ الفاتورة كصورة بنجاح");
    } catch {
      showToast("تعذر حفظ الفاتورة كصورة، حاول مرة أخرى");
    } finally {
      setExporting(null);
    }
  };

  const handleShare = async () => {
    if (!invoiceRef.current || exporting) return;
    setExporting("share");
    try {
      const { toBlob } = await import("html-to-image");
      const blob = await toBlob(invoiceRef.current, {
        quality: 0.98,
        pixelRatio: 2.5,
        cacheBust: true,
        backgroundColor: "#FAF5F0",
      });
      if (!blob) throw new Error("Blob failed");

      const file = new File([blob], `RivaStep-Invoice-${order.id}.png`, {
        type: "image/png",
      });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Riva Step Invoice #${order.id}`,
          text: `Your Riva Step order invoice #${order.id}`,
          files: [file],
        });
        showToast("تمت مشاركة الفاتورة");
      } else {
        triggerDownload(blob, `RivaStep-Invoice-${order.id}.png`);
        showToast("تم تنزيل الفاتورة لإرسالها للعميلة");
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        // User cancelled share sheet
      } else {
        showToast("تعذر مشاركة الفاتورة");
      }
    } finally {
      setExporting(null);
    }
  };

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-ink/60 backdrop-blur-xs font-arabic"
    >
      <div className="bg-cream rounded-2xl border border-border max-w-2xl w-full shadow-2xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Clean Sticky Admin Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-border bg-card/80 no-print shrink-0">
          <div>
            <h3 className="text-sm font-bold text-ink">
              فاتورة العميلة —{" "}
              <span className="font-num text-burgundy">{order.id}</span>
            </h3>
            <p className="text-[11px] text-ink-muted">
              احفظها كصورة أو شاركها مباشرة على واتساب للعميلة
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => void handleDownloadPng()}
              className="h-9 px-3.5 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep disabled:opacity-60 transition"
            >
              {exporting === "png" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              <span>حفظ صورة</span>
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => void handleShare()}
              className="h-9 px-3.5 rounded-full bg-cream border border-border text-ink text-xs font-semibold flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy disabled:opacity-60 transition"
            >
              {exporting === "share" ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-burgundy" />
              )}
              <span>مشاركة</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3.5 rounded-full bg-cream border border-border text-ink text-xs font-semibold flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="w-9 h-9 rounded-full bg-cream border border-border flex items-center justify-center text-ink-muted hover:text-burgundy transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Invoice Preview */}
        <div className="p-4 sm:p-6 overflow-y-auto no-scrollbar">
          {/* Minimal Luxury English Editorial Invoice — 100% Riva Step Storefront Identity */}
          <div
            ref={invoiceRef}
            dir="ltr"
            className="print-only-waybill bg-[#FAF5F0] border border-[#E5DCD3] text-[#221115] font-sans"
          >
            {/* Slim Signature Burgundy Top Bar */}
            <div className="h-1.5 w-full bg-[#6B0F24]" />

            <div className="px-7 py-8 sm:px-10 sm:py-10 space-y-8">
              {/* Editorial Masthead */}
              <div className="flex items-start justify-between gap-6 pb-7 border-b border-[#E5DCD3]">
                <div className="space-y-2">
                  <RivaLogo variant="burgundy" />
                  <p className="text-[9px] tracking-[0.28em] uppercase text-[#9E7D44] font-medium">
                    {settings.taglineEn}
                  </p>
                </div>

                <div className="text-right space-y-1">
                  <p className="text-[10px] tracking-[0.26em] uppercase text-[#9E7D44] font-semibold">
                    Atelier Receipt
                  </p>
                  <h2 className="font-editorial text-3xl sm:text-4xl font-semibold text-[#221115] leading-none tracking-tight">
                    Invoice
                  </h2>
                  <p className="text-xs font-num font-semibold text-[#6B0F24] pt-1">
                    #{order.id}
                  </p>
                </div>
              </div>

              {/* Clean 2-Column Metadata (No Boxy Cards) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 text-xs">
                <div className="sm:col-span-7 space-y-1.5">
                  <p className="text-[10px] tracking-[0.22em] uppercase text-[#9E7D44] font-semibold">
                    Billed To
                  </p>
                  <p className="text-sm font-semibold text-[#221115]" dir="auto">
                    {order.customerName}
                  </p>
                  <p className="font-num text-xs text-[#6B5B5E]">
                    {order.customerPhone}
                    {order.altPhone ? ` · ${order.altPhone}` : ""}
                  </p>
                  <p
                    className="text-xs text-[#6B5B5E] leading-relaxed pt-0.5"
                    dir="auto"
                  >
                    {govEn}
                    {order.city ? `, ${order.city}` : ""}
                    {order.address ? ` — ${order.address}` : ""}
                  </p>
                </div>

                <div className="sm:col-span-5 sm:text-right space-y-2.5">
                  <div>
                    <p className="text-[10px] tracking-[0.22em] uppercase text-[#9E7D44] font-semibold">
                      Date Issued
                    </p>
                    <p className="text-xs font-num font-medium text-[#221115] mt-0.5">
                      {formattedDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] tracking-[0.22em] uppercase text-[#9E7D44] font-semibold">
                      Payment Method
                    </p>
                    <p className="text-xs font-medium text-[#221115] mt-0.5">
                      {PAYMENT_LABELS_EN[order.paymentMethod]}
                    </p>
                  </div>
                </div>
              </div>

              {/* Minimal Editorial Items Table */}
              <div>
                <table className="w-full text-xs text-left border-collapse">
                  <thead>
                    <tr className="border-y border-[#221115]/15 text-[10px] tracking-[0.2em] uppercase text-[#7D686D]">
                      <th className="py-3 font-semibold">Piece</th>
                      <th className="py-3 px-2 font-semibold text-center">
                        Size
                      </th>
                      <th className="py-3 px-2 font-semibold text-center">
                        Qty
                      </th>
                      <th className="py-3 font-semibold text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E9E1D8]">
                    {order.items.map((item, idx) => (
                      <tr key={`${item.productId}-${idx}`}>
                        <td className="py-3.5 pr-3">
                          <div className="flex items-center gap-3">
                            {item.image && (
                              <Image
                                src={inlineImages[item.image] || item.image}
                                alt={item.nameEn || item.nameAr}
                                width={44}
                                height={52}
                                unoptimized
                                className="w-11 h-[52px] object-cover bg-[#F2EBE3] border border-[#E5DCD3] shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-medium text-[#221115] text-[13px]">
                                {item.nameEn || item.nameAr}
                              </p>
                              <p className="text-[11px] text-[#7D686D] font-num mt-0.5">
                                {formatEGP(item.price)} each
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-2 text-center font-num text-[#6B5B5E]">
                          {item.variantLabel || "—"}
                        </td>
                        <td className="py-3.5 px-2 text-center font-num font-medium text-[#221115]">
                          {item.qty}
                        </td>
                        <td className="py-3.5 text-right font-num font-semibold text-[#221115] whitespace-nowrap">
                          {formatEGP(item.price * item.qty)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Right-Aligned Minimal Totals */}
              <div className="flex justify-end pt-1">
                <div className="w-full sm:w-72 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-[#6B5B5E]">
                    <span>Subtotal</span>
                    <span className="font-num font-medium text-[#221115]">
                      {formatEGP(order.subtotal)}
                    </span>
                  </div>

                  {order.discountAmount > 0 && (
                    <div className="flex items-center justify-between text-[#2D6A4F]">
                      <span>
                        Discount{order.promoCode ? ` (${order.promoCode})` : ""}
                      </span>
                      <span className="font-num font-medium">
                        -{formatEGP(order.discountAmount)}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between text-[#6B5B5E]">
                    <span>Shipping ({govEn})</span>
                    <span className="font-num font-medium text-[#221115]">
                      {order.shippingFee === 0
                        ? "Complimentary"
                        : formatEGP(order.shippingFee)}
                    </span>
                  </div>

                  {order.depositPaid > 0 && (
                    <div className="flex items-center justify-between text-[#2D6A4F]">
                      <span>Deposit Paid</span>
                      <span className="font-num font-medium">
                        -{formatEGP(order.depositPaid)}
                      </span>
                    </div>
                  )}

                  <div className="pt-3 mt-2 border-t border-[#6B0F24]/30 flex items-baseline justify-between">
                    <span className="text-[11px] tracking-[0.18em] uppercase font-semibold text-[#6B0F24]">
                      {order.depositPaid > 0 ? "Balance Due" : "Total"}
                    </span>
                    <span className="font-editorial text-2xl font-semibold text-[#6B0F24] tracking-tight">
                      {formatEGP(
                        order.depositPaid > 0 ? remainingCod : order.total
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Refined Atelier Footer */}
              <div className="pt-6 border-t border-[#E5DCD3] flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#7D686D]">
                <p className="font-editorial italic text-sm text-[#6B0F24]">
                  Thank you for stepping with Riva Step
                </p>
                <p className="tracking-wide text-center sm:text-right">
                  Inspection before payment · 14-day exchange ·{" "}
                  <span className="font-num text-[#221115] font-medium">
                    {settings.phone}
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
