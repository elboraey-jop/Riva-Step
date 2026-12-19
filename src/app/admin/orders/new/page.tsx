"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Minus, Plus, Search, Trash2 } from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { AdminSelect } from "@/components/admin/AdminSelect";
import { getCentersForGovernorateAr } from "@/lib/locations";
import { isValidEgyptPhone, normalizeEgyptPhone } from "@/lib/validation";
import type {
  Department,
  OrderItem,
  OrderSource,
  PaymentMethod,
  Product,
} from "@/types/store";

export default function AdminManualOrderPage() {
  const router = useRouter();
  const { products, shipping, calculateShipping, createManualOrder, showToast } =
    useRivaStore();

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [governorate, setGovernorate] = useState(
    shipping.governorates[0]?.nameAr || "القاهرة"
  );
  const centers = useMemo(
    () => getCentersForGovernorateAr(governorate),
    [governorate]
  );
  const [city, setCity] = useState(
    () =>
      getCentersForGovernorateAr(
        shipping.governorates[0]?.nameAr || "القاهرة"
      )[0]?.ar || ""
  );
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");
  const [source, setSource] = useState<OrderSource>("whatsapp");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cod");
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  const [pickerDept, setPickerDept] = useState<Department>("bags");
  const [pickerQuery, setPickerQuery] = useState("");
  const [items, setItems] = useState<OrderItem[]>([]);
  const [error, setError] = useState("");

  const pickerProducts = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    return products
      .filter((p) => p.department === pickerDept && p.active)
      .filter((p) =>
        !q
          ? true
          : p.nameAr.toLowerCase().includes(q) ||
            p.nameEn.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q)
      );
  }, [products, pickerDept, pickerQuery]);

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const afterDisc = Math.max(0, subtotal - discountAmount);
  const shippingFee = calculateShipping(governorate, afterDisc);
  const total = afterDisc + shippingFee;

  const addItem = (p: Product, variantLabel: string) => {
    setItems((prev) => {
      const idx = prev.findIndex(
        (i) => i.productId === p.id && i.variantLabel === variantLabel
      );
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [
        ...prev,
        {
          productId: p.id,
          department: p.department,
          nameAr: p.nameAr || p.nameEn,
          nameEn: p.nameEn,
          image: p.images[0],
          variantLabel,
          qty: 1,
          price: p.price,
        },
      ];
    });
    showToast(`تمت إضافة "${p.nameAr || p.nameEn}" للأوردر`);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const cleanPhone = normalizeEgyptPhone(customerPhone);
    if (!customerName.trim() || !customerPhone.trim() || items.length === 0) {
      showToast("يرجى إكمال بيانات العميلة واختيار قطعة واحدة على الأقل");
      return;
    }

    if (!isValidEgyptPhone(cleanPhone)) {
      const msg = "يرجى إدخال رقم موبايل مصري صحيح (مثال: 010xxxxxxxx)";
      setError(msg);
      showToast(msg);
      return;
    }

    createManualOrder({
      customerName: customerName.trim(),
      customerPhone: cleanPhone,
      governorate,
      city: city.trim() || governorate,
      address: address.trim() || "سيتم التأكيد هاتفياً",
      notes: notes.trim() || undefined,
      source,
      paymentMethod,
      depositPaid: 0,
      discountAmount,
      items,
      status: "confirmed",
    });

    router.push("/admin/orders");
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs text-ink-muted hover:text-burgundy mb-1"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>العودة للأوردرات</span>
          </Link>
          <h1 className="text-xl sm:text-2xl font-bold text-ink">
            إنشاء أوردر جديد
          </h1>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
      >
        {/* Right: Product Picker */}
        <div className="lg:col-span-7 space-y-4">
          <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-bold text-ink">اختيار المنتجات</h2>
              <div className="flex items-center gap-4 text-xs">
                <button
                  type="button"
                  onClick={() => setPickerDept("bags")}
                  className={`pb-1 transition ${
                    pickerDept === "bags"
                      ? "text-burgundy font-bold border-b-2 border-burgundy"
                      : "text-ink-muted"
                  }`}
                >
                  الشنط
                </button>
                <button
                  type="button"
                  onClick={() => setPickerDept("shoes")}
                  className={`pb-1 transition ${
                    pickerDept === "shoes"
                      ? "text-burgundy font-bold border-b-2 border-burgundy"
                      : "text-ink-muted"
                  }`}
                >
                  الشوزات
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                placeholder="بحث بالاسم أو الماركة..."
                className="w-full h-10 pr-10 pl-3 rounded-xl bg-cream/60 border border-border text-xs focus:outline-none focus:border-burgundy"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto">
              {pickerProducts.map((p) => (
                <div
                  key={p.id}
                  className="p-3 rounded-xl bg-cream/55 border border-border/80 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <Image
                      src={p.images[0]}
                      alt={p.nameAr || p.nameEn}
                      width={44}
                      height={48}
                      unoptimized={
                        !p.images[0].startsWith("/") &&
                        !p.images[0].includes("res.cloudinary.com")
                      }
                      className="w-11 h-12 rounded-lg object-cover bg-studio shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink truncate">
                        {p.nameAr || p.nameEn}
                      </p>
                      <p
                        dir="ltr"
                        className="text-xs font-num font-bold text-burgundy text-right"
                      >
                        {formatEGP(p.price)}
                      </p>
                    </div>
                  </div>

                  {p.department === "bags" ? (
                    <button
                      type="button"
                      onClick={() => addItem(p, "")}
                      className="px-3 py-1 rounded-full bg-card border border-border hover:bg-burgundy hover:text-cream hover:border-burgundy text-[11px] font-semibold transition self-start"
                    >
                      + إضافة
                    </button>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {(p.shoeSpecs?.sizes ?? [])
                        .filter((s) => s.stock > 0)
                        .map((s) => (
                          <button
                            key={s.size}
                            type="button"
                            onClick={() => addItem(p, `مقاس ${s.size}`)}
                            className="w-7 h-7 rounded-lg bg-card border border-border hover:bg-burgundy hover:text-cream hover:border-burgundy text-[11px] font-num font-semibold transition"
                          >
                            {s.size}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Selected Items */}
          <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-3">
            <h2 className="text-sm font-bold text-ink">
              القطع المختارة (<span className="font-num">{items.length}</span>)
            </h2>
            {items.length === 0 ? (
              <p className="text-xs text-ink-muted py-4 text-center">
                اختر القطع من القائمة بالأعلى لإضافتها للأوردر.
              </p>
            ) : (
              <div className="divide-y divide-border/70">
                {items.map((it, idx) => (
                  <div
                    key={`${it.productId}-${it.variantLabel}`}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Image
                        src={it.image}
                        alt={it.nameAr || it.nameEn}
                        width={40}
                        height={44}
                        unoptimized={
                          !it.image.startsWith("/") &&
                          !it.image.includes("res.cloudinary.com")
                        }
                        className="w-10 h-11 rounded-lg object-cover bg-studio shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-ink truncate">
                          {it.nameAr || it.nameEn}
                        </p>
                        {it.variantLabel && (
                          <p className="text-[11px] text-ink-muted">
                            {it.variantLabel}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="inline-flex items-center rounded-full border border-border bg-cream/60">
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) =>
                              prev
                                .map((x, i) =>
                                  i === idx ? { ...x, qty: x.qty - 1 } : x
                                )
                                .filter((x) => x.qty > 0)
                            )
                          }
                          className="w-6 h-6 flex items-center justify-center"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-2 font-num font-bold">{it.qty}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setItems((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, qty: x.qty + 1 } : x
                              )
                            )
                          }
                          className="w-6 h-6 flex items-center justify-center"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="حذف"
                        className="text-ink-muted hover:text-red-600 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Left: Customer & Payment Summary */}
        <div className="lg:col-span-5 p-5 rounded-2xl bg-card border border-border space-y-4 lg:sticky lg:top-20">
          <h2 className="text-sm font-bold text-ink">بيانات العميلة والدفع</h2>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold block mb-1">اسم العميلة *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border focus:outline-none focus:border-burgundy"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">رقم الموبايل *</label>
              <input
                type="tel"
                required
                dir="ltr"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left focus:outline-none focus:border-burgundy"
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">المحافظة</label>
              <AdminSelect
                ariaLabel="المحافظة"
                value={governorate}
                onChange={(nextGov) => {
                  setGovernorate(nextGov);
                  const nextCenters = getCentersForGovernorateAr(nextGov);
                  setCity(nextCenters[0]?.ar || "");
                }}
                options={shipping.governorates.map((g) => ({
                  value: g.nameAr,
                  label: `${g.nameAr} (${g.fee} EGP)`,
                }))}
              />
            </div>
            <div>
              <label className="font-semibold block mb-1">المركز / المنطقة</label>
              <AdminSelect
                ariaLabel="المركز / المنطقة"
                value={city}
                onChange={setCity}
                options={centers.map((c) => ({
                  value: c.ar,
                  label: c.ar,
                }))}
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="font-semibold block mb-1">العنوان بالتفصيل</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border focus:outline-none focus:border-burgundy"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="font-semibold block mb-1">مصدر الطلب</label>
              <AdminSelect<OrderSource>
                ariaLabel="مصدر الطلب"
                value={source}
                onChange={setSource}
                options={[
                  { value: "whatsapp", label: "واتساب" },
                  { value: "instagram", label: "إنستجرام" },
                  { value: "tiktok", label: "تيك توك" },
                  { value: "phone", label: "مكالمة" },
                  { value: "website", label: "الموقع" },
                ]}
              />
            </div>

            <div>
              <label className="font-semibold block mb-1">طريقة الدفع</label>
              <AdminSelect<PaymentMethod>
                ariaLabel="طريقة الدفع"
                value={paymentMethod}
                onChange={setPaymentMethod}
                options={[
                  { value: "cod", label: "عند الاستلام" },
                  { value: "instapay", label: "إنستاباي" },
                  { value: "wallet", label: "محفظة إلكترونية" },
                ]}
              />
            </div>

            <div className="col-span-2">
              <label className="font-semibold block mb-1">
                الخصم (<span className="font-num">EGP</span>)
              </label>
              <input
                type="number"
                min={0}
                dir="ltr"
                value={discountAmount}
                onChange={(e) => setDiscountAmount(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border font-num text-left"
              />
            </div>
          </div>

          <div className="text-xs">
            <label className="font-semibold block mb-1">ملاحظات (اختياري)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-10 px-3 rounded-xl bg-cream/60 border border-border focus:outline-none focus:border-burgundy"
            />
          </div>

          <div className="p-4 rounded-xl bg-cream/70 border border-border space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span>المجموع</span>
              <span dir="ltr" className="font-num font-semibold">
                {formatEGP(subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span>الشحن</span>
              <span dir="ltr" className="font-num font-semibold">
                {formatEGP(shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-bold text-burgundy pt-2 border-t border-border">
              <span>الإجمالي</span>
              <span dir="ltr" className="font-num">
                {formatEGP(total)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={items.length === 0}
            className="w-full h-11 rounded-full bg-burgundy text-cream text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-burgundy-deep disabled:opacity-50 transition"
          >
            <Check className="w-4 h-4" />
            <span>تأكيد وحفظ الأوردر</span>
          </button>
        </div>
      </form>
    </div>
  );
}
