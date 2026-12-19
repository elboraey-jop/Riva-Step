"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  Wallet,
  X,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { uploadReceiptToCloudinary } from "@/lib/cloudinary";
import { isValidEgyptPhone, normalizeEgyptPhone } from "@/lib/validation";
import {
  getCentersForGovernorateAr,
  getGovernorateEnFromAr,
} from "@/lib/locations";
import { trackEvent } from "@/lib/analytics";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { StorefrontSelect } from "@/components/StorefrontSelect";
import type { PaymentMethod } from "@/types/store";

export default function CheckoutPage() {
  const router = useRouter();
  const {
    cart,
    subtotal,
    discountAmount,
    promoCode,
    promoApplied,
    promoError,
    applyPromo,
    removePromo,
    shipping,
    settings,
    customer,
    calculateShipping,
    placeOrderAsync,
    showToast,
  } = useRivaStore();

  const activeGovs = shipping.governorates.filter((g) => g.active);

  const [customerName, setCustomerName] = useState(customer?.name ?? "");
  const [customerPhone, setCustomerPhone] = useState(customer?.phone ?? "");
  const [altPhone, setAltPhone] = useState("");
  const [governorate, setGovernorate] = useState(
    customer?.governorate || activeGovs[0]?.nameAr || "القاهرة"
  );
  const centers = getCentersForGovernorateAr(governorate);
  const [city, setCity] = useState(
    () =>
      getCentersForGovernorateAr(
        customer?.governorate || activeGovs[0]?.nameAr || "القاهرة"
      )[0]?.ar || ""
  );
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentProofUrl, setPaymentProofUrl] = useState("");
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [promoInput, setPromoInput] = useState(promoCode);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const initiatedRef = useRef(false);
  useEffect(() => {
    if (initiatedRef.current || cart.length === 0) return;
    initiatedRef.current = true;
    trackEvent("InitiateCheckout", {
      value: Math.max(0, subtotal - discountAmount),
      content_ids: cart.map((c) => c.productId),
      num_items: cart.reduce((s, c) => s + c.qty, 0),
    });
  }, [cart, subtotal, discountAmount]);

  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = calculateShipping(governorate, afterDiscount);
  const total = afterDiscount + shippingFee;

  const copyText = (val: string, label: string) => {
    navigator.clipboard?.writeText(val);
    showToast(`Copied ${label}: ${val}`);
  };

  const handleReceiptUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingReceipt(true);
    setError("");
    try {
      const url = await uploadReceiptToCloudinary(file);
      setPaymentProofUrl(url);
      showToast("Receipt uploaded successfully");
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Could not upload receipt image."
      );
    } finally {
      setUploadingReceipt(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const cleanPhone = normalizeEgyptPhone(customerPhone);
    const cleanAlt = altPhone.trim() ? normalizeEgyptPhone(altPhone) : "";

    if (
      !customerName.trim() ||
      !customerPhone.trim() ||
      !city.trim() ||
      !address.trim()
    ) {
      setError("Please complete name, phone, area, and full delivery address.");
      return;
    }

    if (!isValidEgyptPhone(cleanPhone)) {
      setError(
        "Please enter a valid Egyptian mobile number (e.g. 01023456789)."
      );
      return;
    }

    if (cleanAlt && !isValidEgyptPhone(cleanAlt)) {
      setError(
        "Alternate phone must be a valid Egyptian mobile number (e.g. 01023456789)."
      );
      return;
    }

    if (process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && !turnstileToken) {
      setError("Please complete the verification check before placing your order.");
      return;
    }

    setSubmitting(true);
    try {
      const order = await placeOrderAsync({
        customerName: customerName.trim(),
        customerPhone: cleanPhone,
        altPhone: cleanAlt || undefined,
        governorate,
        city: city.trim(),
        address: address.trim(),
        notes: notes.trim() || undefined,
        paymentMethod,
        paymentReference:
          paymentMethod !== "cod" && paymentReference.trim()
            ? paymentReference.trim()
            : undefined,
        paymentProofUrl:
          paymentMethod !== "cod" && paymentProofUrl
            ? paymentProofUrl
            : undefined,
        turnstileToken: turnstileToken || undefined,
        source: "website",
      });
      router.push(`/checkout/success?order=${order.id}`);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to complete your order right now. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-editorial text-2xl text-ink">Your bag is empty</h1>
        <Link
          href="/shop"
          className="inline-block px-6 py-3 rounded-full bg-burgundy text-cream text-xs uppercase tracking-wider font-semibold"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const transferVerificationPanel = (
    <div className="p-4 bg-cream border border-border border-r-2 border-r-burgundy space-y-3 text-xs font-arabic">
      <div className="flex items-center gap-2 pb-2.5 border-b border-border/70">
        <ShieldCheck className="w-4 h-4 text-burgundy shrink-0" />
        <p className="font-semibold text-ink text-[13px]">
          تأكيد التحويل
        </p>
      </div>
      <p className="text-ink-muted leading-relaxed">
        أضف رقم المُرسِل أو ارفع صورة الإيصال لتسريع تأكيد طلبك.
      </p>
      <div>
        <label className="font-semibold text-ink block mb-1">
          رقم المُرسِل
        </label>
        <p className="text-[11px] text-ink-muted mb-1.5">
          رقم التليفون اللي تم التحويل منه.
        </p>
        <input
          type="text"
          dir="ltr"
          value={paymentReference}
          onChange={(e) => setPaymentReference(e.target.value)}
          placeholder="01023456789"
          className="w-full h-10 px-3 bg-card border border-border text-sm font-num focus:outline-none focus:border-burgundy"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-burgundy text-burgundy font-semibold cursor-pointer hover:bg-burgundy hover:text-cream transition">
          {uploadingReceipt ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <ImagePlus className="w-3.5 h-3.5" />
          )}
          <span>
            {uploadingReceipt
              ? "جاري الرفع..."
              : paymentProofUrl
                ? "تغيير الإيصال"
                : "ارفع صورة الإيصال"}
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={uploadingReceipt}
            onChange={(e) => void handleReceiptUpload(e)}
            className="hidden"
          />
        </label>

        {paymentProofUrl && (
          <div className="flex items-center gap-2 bg-card border border-border p-1 pr-2">
            <Image
              src={paymentProofUrl}
              alt="Receipt preview"
              width={36}
              height={36}
              unoptimized={
                !paymentProofUrl.startsWith("/") &&
                !paymentProofUrl.includes("res.cloudinary.com")
              }
              className="w-9 h-9 object-cover bg-studio"
            />
            <span className="text-[11px] text-emerald-700 font-medium">
              تم الرفع
            </span>
            <button
              type="button"
              onClick={() => setPaymentProofUrl("")}
              aria-label="حذف الإيصال"
              className="text-ink-muted hover:text-red-700"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div dir="rtl" className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-12 text-right">
      <div className="mb-8 text-center">
        <p className="text-[10px] tracking-[0.24em] uppercase text-gold font-semibold">
          Riva Step Checkout
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-ink mt-1">
          Shipping &amp; Payment
        </h1>
      </div>

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 bg-card border border-border space-y-4">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink font-arabic">
              بيانات المستلم
            </h2>
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
              <div>
                <label className="text-xs font-medium text-ink block mb-1.5 font-arabic">
                  الاسم بالكامل *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Sara Ahmed"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink block mb-1.5 font-arabic">
                  رقم الهاتف *
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="01023456789"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num text-left focus:outline-none focus:border-burgundy"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
              <div className="min-w-0">
                <label className="text-xs font-medium text-ink block mb-1.5 font-arabic">
                  المحافظة *
                </label>
                <StorefrontSelect
                  dir="rtl"
                  ariaLabel="المحافظة"
                  value={governorate}
                  searchPlaceholder="ابحث عن المحافظة..."
                  onChange={(nextGov) => {
                    setGovernorate(nextGov);
                    const nextCenters = getCentersForGovernorateAr(nextGov);
                    setCity(nextCenters[0]?.ar || "");
                  }}
                  options={activeGovs.map((g) => ({
                    value: g.nameAr,
                    label: g.nameAr,
                    sublabel: formatEGP(g.fee),
                    searchTerms: `${getGovernorateEnFromAr(g.nameAr)} ${g.nameAr}`,
                  }))}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-ink block mb-1.5 font-arabic">
                  المركز *
                </label>
                <StorefrontSelect
                  dir="rtl"
                  ariaLabel="المركز"
                  value={city}
                  placeholder="اختر المركز"
                  searchPlaceholder="ابحث عن المركز..."
                  onChange={setCity}
                  options={centers.map((c) => ({
                    value: c.ar,
                    label: c.ar,
                    searchTerms: `${c.en} ${c.ar}`,
                  }))}
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-medium text-ink block mb-1.5 font-arabic">
                العنوان بالتفصيل *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="الشارع، المبنى، الدور، علامة مميزة"
                className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="text-xs font-medium text-ink block mb-1.5 font-arabic">
                  رقم تليفون احتياطي
                </label>
                <input
                  type="tel"
                  dir="ltr"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="01023456789"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm font-num text-left focus:outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-ink block mb-1.5 font-arabic">
                  تفاصيل
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أوقات الاتصال المفضلة"
                  className="w-full h-11 px-3.5 bg-cream border border-border text-sm focus:outline-none focus:border-burgundy"
                />
              </div>
            </div>
          </div>

          {/* Payment */}
          <div className="p-6 bg-card border border-border space-y-3">
            <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink font-arabic">
              طريقة الدفع
            </h2>

            {settings.codEnabled && (
              <label
                className={`flex items-start gap-3 p-4 border cursor-pointer transition ${
                  paymentMethod === "cod"
                    ? "border-burgundy bg-blush/40"
                    : "border-border bg-cream"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "cod"}
                  onChange={() => setPaymentMethod("cod")}
                  className="mt-1 accent-[#6B0F24]"
                />
                <div className="text-xs">
                  <span className="font-semibold text-ink text-sm flex items-center gap-2">
                    <Banknote className="w-4 h-4 text-burgundy shrink-0" />
                    <span className="font-arabic">دفع عند الاستلام</span>
                  </span>
                </div>
              </label>
            )}

            {settings.instapayEnabled && (
              <label
                className={`flex items-start gap-3 p-4 border cursor-pointer transition ${
                  paymentMethod === "instapay"
                    ? "border-burgundy bg-blush/40"
                    : "border-border bg-cream"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "instapay"}
                  onChange={() => setPaymentMethod("instapay")}
                  className="mt-1 accent-[#6B0F24]"
                />
                <div className="flex-1 text-xs space-y-1.5">
                  <span className="font-semibold text-ink text-sm flex items-center gap-2">
                    <Smartphone className="w-4 h-4 text-burgundy shrink-0" />
                    <span>InstaPay Transfer</span>
                  </span>
                  <p className="text-ink-muted font-arabic">
                    حوّل المبلغ على حساب إنستاباي ده.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 bg-card border border-border font-num font-bold text-burgundy">
                      {settings.instapayAccount}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(settings.instapayAccount, "InstaPay")
                      }
                      className="inline-flex items-center gap-1 text-burgundy font-semibold hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span className="font-arabic">نسخ</span>
                    </button>
                  </div>
                </div>
              </label>
            )}

            {paymentMethod === "instapay" && transferVerificationPanel}

            {settings.walletEnabled && (
              <label
                className={`flex items-start gap-3 p-4 border cursor-pointer transition ${
                  paymentMethod === "wallet"
                    ? "border-burgundy bg-blush/40"
                    : "border-border bg-cream"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === "wallet"}
                  onChange={() => setPaymentMethod("wallet")}
                  className="mt-1 accent-[#6B0F24]"
                />
                <div className="flex-1 text-xs space-y-1.5">
                  <span className="font-semibold text-ink text-sm flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-burgundy shrink-0" />
                    <span>Mobile Wallet</span>
                  </span>
                  <p className="text-ink-muted font-arabic">
                    حوّل المبلغ على رقم المحفظة ده.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 bg-card border border-border font-num font-bold text-burgundy">
                      {settings.walletNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(settings.walletNumber, "Wallet Number")
                      }
                      className="inline-flex items-center gap-1 text-burgundy font-semibold hover:underline"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span className="font-arabic">نسخ</span>
                    </button>
                  </div>
                </div>
              </label>
            )}

            {paymentMethod === "wallet" && transferVerificationPanel}
          </div>
        </div>

        {/* Summary */}
        <div className="lg:col-span-5 p-6 bg-card border border-border space-y-4 sticky top-24 font-arabic">
          <h2 className="text-xs uppercase tracking-[0.16em] font-semibold text-ink">
            ملخص الطلب
          </h2>

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {cart.map((item) => (
              <div
                key={`${item.productId}-${item.variantLabel}`}
                className="flex items-center gap-3 pb-2.5 border-b border-border/60"
              >
                <Image
                  src={item.image}
                  alt={item.nameEn}
                  width={48}
                  height={56}
                  unoptimized={
                    !item.image.startsWith("/") &&
                    !item.image.includes("res.cloudinary.com")
                  }
                  className="w-12 h-14 object-cover bg-studio shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-ink truncate">
                    {item.nameEn}
                  </p>
                  <p className="text-[11px] text-ink-muted">
                    {item.variantLabel ? `${item.variantLabel} × ` : "الكمية: "}
                    <span className="font-num">{item.qty}</span>
                  </p>
                </div>
                <span className="text-xs font-num font-semibold text-burgundy">
                  {formatEGP(item.price * item.qty)}
                </span>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div className="pt-1 space-y-1.5">
            {promoApplied ? (
              <div className="flex items-center justify-between px-3 py-2 bg-emerald-50 border border-emerald-200 text-xs">
                <span className="inline-flex items-center gap-1.5 text-emerald-800 font-semibold font-num">
                  <Tag className="w-3.5 h-3.5" />
                  {promoCode}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    removePromo();
                    setPromoInput("");
                  }}
                  className="text-[11px] text-emerald-800 hover:underline font-medium font-arabic"
                >
                  إزالة
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value)}
                  placeholder="كود الخصم (مثال: RIVA10)"
                  className="flex-1 h-10 px-3 bg-cream border border-border text-xs font-num uppercase placeholder:normal-case placeholder:font-arabic placeholder:font-sans focus:outline-none focus:border-burgundy"
                />
                <button
                  type="button"
                  onClick={() => applyPromo(promoInput)}
                  className="px-4 h-10 border border-burgundy text-burgundy text-xs font-semibold hover:bg-burgundy hover:text-cream transition font-arabic"
                >
                  تطبيق
                </button>
              </div>
            )}
            {promoError && (
              <p className="text-[11px] text-red-700">{promoError}</p>
            )}
          </div>

          <div className="space-y-2 text-xs pt-2">
            <div className="flex justify-between text-ink-muted">
              <span>المجموع الفرعي</span>
              <span className="font-num font-semibold text-ink">
                {formatEGP(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>الخصم</span>
                <span className="font-num">-{formatEGP(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <span>الشحن ({governorate})</span>
              <span className="font-num font-semibold text-ink">
                {shippingFee === 0 ? "Free" : formatEGP(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-ink pt-3 border-t border-border">
              <span>الإجمالي</span>
              <span className="font-num text-burgundy">{formatEGP(total)}</span>
            </div>
          </div>

          <TurnstileWidget onToken={setTurnstileToken} />

          <button
            type="submit"
            disabled={submitting || uploadingReceipt}
            className="w-full h-12 rounded-full bg-burgundy text-cream text-sm font-semibold flex items-center justify-center gap-2 hover:bg-burgundy-deep disabled:opacity-60 transition font-arabic"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Check className="w-4 h-4" />
            )}
            <span>{submitting ? "جاري تأكيد الطلب..." : "تأكيد الطلب"}</span>
          </button>

          <div className="flex items-center justify-center gap-4 text-[11px] text-ink-muted pt-1">
            <span className="flex items-center gap-1">
              <Truck className="w-3.5 h-3.5 text-burgundy" /> التوصيل خلال 2–4 أيام
            </span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-burgundy" /> الفحص قبل الدفع
            </span>
          </div>
        </div>
      </form>
    </div>
  );
}
