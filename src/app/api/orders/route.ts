import { NextRequest, NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebaseAdmin";
import {
  getServerCoupon,
  getServerProducts,
  getServerSettings,
  getServerShipping,
} from "@/lib/serverCatalog";
import { SEED_SHIPPING } from "@/data/seed";
import {
  checkRateLimit,
  getClientIp,
  verifyTurnstileToken,
} from "@/lib/rateLimit";
import {
  formatSequentialOrderCode,
  isValidEgyptPhone,
  normalizeEgyptPhone,
} from "@/lib/validation";
import { notifyNewOrder } from "@/lib/notifications";
import { reportError } from "@/lib/monitoring";
import type {
  Coupon,
  Order,
  OrderItem,
  PaymentMethod,
  Product,
  ShippingConfig,
  SiteSettings,
} from "@/types/store";

export const runtime = "nodejs";

interface OrderCreateRequest {
  customerName: string;
  customerPhone: string;
  altPhone?: string;
  governorate: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: PaymentMethod;
  paymentReference?: string;
  paymentProofUrl?: string;
  promoCode?: string;
  turnstileToken?: string;
  items: Array<{
    productId: string;
    variantLabel?: string;
    qty: number;
  }>;
}

function parseShoeSize(variantLabel?: string): number | null {
  if (!variantLabel) return null;
  const m = variantLabel.match(/\d{2}/);
  return m ? Number(m[0]) : null;
}

function computeShippingFee(
  shipping: ShippingConfig,
  governorate: string,
  afterDiscount: number
): number {
  if (
    shipping.freeShippingEnabled &&
    afterDiscount >= shipping.freeShippingThreshold &&
    afterDiscount > 0
  ) {
    return 0;
  }
  const gov = shipping.governorates.find(
    (g) => g.nameAr === governorate && g.active
  );
  return gov ? gov.fee : shipping.defaultFee;
}

function computeCouponDiscount(
  subtotal: number,
  promoCode: string | undefined,
  coupon: Coupon | null,
  settings: SiteSettings
): { discountAmount: number; appliedCode?: string } {
  const cleanCode = promoCode?.trim().toUpperCase();
  if (!cleanCode) return { discountAmount: 0 };

  if (coupon && coupon.active) {
    const expired =
      coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now();
    const maxedOut = coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses;
    if (!expired && !maxedOut && subtotal >= (coupon.minOrder || 0)) {
      const amt =
        coupon.type === "fixed"
          ? Math.min(subtotal, Math.round(coupon.value))
          : Math.round((subtotal * coupon.value) / 100);
      return { discountAmount: Math.max(0, amt), appliedCode: coupon.code };
    }
    return { discountAmount: 0 };
  }

  // Fallback to legacy single promo in settings
  if (
    settings.promoActive &&
    settings.promoCode &&
    cleanCode === settings.promoCode.trim().toUpperCase()
  ) {
    return {
      discountAmount: Math.round(
        (subtotal * settings.promoDiscountPercent) / 100
      ),
      appliedCode: cleanCode,
    };
  }

  return { discountAmount: 0 };
}

export async function POST(req: NextRequest) {
  try {
    const ip = getClientIp(req.headers);
    const rl = await checkRateLimit(`order-create:${ip}`, 10, 600);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many order attempts. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const body = (await req.json()) as OrderCreateRequest;

    const turnstileOk = await verifyTurnstileToken(body.turnstileToken, ip);
    if (!turnstileOk) {
      return NextResponse.json(
        { error: "Verification failed. Please refresh and try again." },
        { status: 400 }
      );
    }

    const name = String(body.customerName || "").trim();
    const phone = normalizeEgyptPhone(String(body.customerPhone || ""));
    const governorate = String(body.governorate || "").trim();
    const city = String(body.city || "").trim();
    const address = String(body.address || "").trim();
    const paymentMethod = body.paymentMethod;

    if (name.length < 2 || name.length > 120) {
      return NextResponse.json({ error: "Please enter a valid full name." }, { status: 400 });
    }
    if (!isValidEgyptPhone(phone)) {
      return NextResponse.json(
        { error: "Please enter a valid Egyptian mobile number (e.g. 010xxxxxxxx)." },
        { status: 400 }
      );
    }
    if (!governorate || !city || !address) {
      return NextResponse.json(
        { error: "Please complete governorate, area, and full delivery address." },
        { status: 400 }
      );
    }
    if (!["cod", "instapay", "wallet"].includes(paymentMethod)) {
      return NextResponse.json({ error: "Invalid payment method." }, { status: 400 });
    }
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
      return NextResponse.json({ error: "Your bag is empty." }, { status: 400 });
    }

    const createdAt = new Date().toISOString();
    const adminDb = getAdminDb();

    // ==================== FULL PRODUCTION PATH (FIREBASE ADMIN + ATOMIC TRANSACTION) ====================
    if (adminDb) {
      const createdOrder = await adminDb.runTransaction(async (tx) => {
        const counterRef = adminDb.doc("counters/orders");
        const counterSnap = await tx.get(counterRef);
        const lastSeqRaw = counterSnap.exists
          ? Number((counterSnap.data() as { lastSeq?: number })?.lastSeq ?? 0)
          : 0;
        let nextSeq = Number.isFinite(lastSeqRaw) && lastSeqRaw >= 0 ? Math.floor(lastSeqRaw) + 1 : 1;
        let orderId = formatSequentialOrderCode(nextSeq);

        // Guard against collision if an admin manually created an order with this code
        for (let guard = 0; guard < 25; guard += 1) {
          const existingSnap = await tx.get(adminDb.doc(`orders/${orderId}`));
          if (!existingSnap.exists) break;
          nextSeq += 1;
          orderId = formatSequentialOrderCode(nextSeq);
        }

        const shippingSnap = await tx.get(adminDb.doc("config/shipping"));
        const settingsSnap = await tx.get(adminDb.doc("config/settings"));
        const shipping = shippingSnap.exists
          ? (shippingSnap.data() as ShippingConfig)
          : SEED_SHIPPING;
        const settings = settingsSnap.exists
          ? (settingsSnap.data() as SiteSettings)
          : await getServerSettings();

        const cleanPromo = body.promoCode?.trim().toUpperCase();
        const couponRef = cleanPromo
          ? adminDb.doc(`coupons/${cleanPromo}`)
          : null;
        const couponSnap = couponRef ? await tx.get(couponRef) : null;
        const coupon = couponSnap?.exists
          ? (couponSnap.data() as Coupon)
          : null;

        // Read all unique products inside transaction
        const uniqueIds = Array.from(new Set(body.items.map((i) => i.productId)));
        const productDocs = new Map<string, Product>();
        for (const pid of uniqueIds) {
          const snap = await tx.get(adminDb.doc(`products/${pid}`));
          if (!snap.exists) {
            throw new Error(`PRODUCT_NOT_FOUND:${pid}`);
          }
          const prod = snap.data() as Product;
          if (!prod.active) {
            throw new Error(`PRODUCT_INACTIVE:${prod.nameEn}`);
          }
          productDocs.set(pid, prod);
        }

        const verifiedItems: OrderItem[] = [];
        let subtotal = 0;

        for (const reqItem of body.items) {
          const qty = Math.max(1, Math.min(20, Math.floor(Number(reqItem.qty) || 1)));
          const prod = productDocs.get(reqItem.productId)!;

          if (prod.department === "shoes" && prod.shoeSpecs?.sizes) {
            const sizeNum = parseShoeSize(reqItem.variantLabel);
            const sizeEntry = prod.shoeSpecs.sizes.find((s) => s.size === sizeNum);
            if (!sizeEntry || sizeEntry.stock < qty) {
              throw new Error(`OUT_OF_STOCK:${prod.nameEn} (${reqItem.variantLabel || "size"})`);
            }
            sizeEntry.stock -= qty;
            prod.stock = prod.shoeSpecs.sizes.reduce((acc, s) => acc + s.stock, 0);
          } else {
            if (prod.stock < qty) {
              throw new Error(`OUT_OF_STOCK:${prod.nameEn}`);
            }
            prod.stock -= qty;
          }

          verifiedItems.push({
            productId: prod.id,
            department: prod.department,
            nameAr: prod.nameAr || prod.nameEn,
            nameEn: prod.nameEn,
            image: prod.images[0] || "",
            variantLabel: String(reqItem.variantLabel || ""),
            qty,
            price: prod.price,
          });
          subtotal += prod.price * qty;
        }

        const { discountAmount, appliedCode } = computeCouponDiscount(
          subtotal,
          body.promoCode,
          coupon,
          settings
        );
        const afterDiscount = Math.max(0, subtotal - discountAmount);
        const shippingFee = computeShippingFee(shipping, governorate, afterDiscount);
        const total = afterDiscount + shippingFee;

        // Deduct product stock atomically
        for (const [pid, prod] of productDocs.entries()) {
          if (prod.department === "shoes" && prod.shoeSpecs) {
            tx.update(adminDb.doc(`products/${pid}`), {
              stock: prod.stock,
              shoeSpecs: prod.shoeSpecs,
            });
          } else {
            tx.update(adminDb.doc(`products/${pid}`), { stock: prod.stock });
          }
        }

        if (coupon && couponRef && appliedCode === coupon.code) {
          tx.update(couponRef, { usedCount: (coupon.usedCount || 0) + 1 });
        }

        const order: Order = {
          id: orderId,
          createdAt,
          status: "new",
          source: "website",
          customerName: name,
          customerPhone: phone,
          ...(body.altPhone?.trim() ? { altPhone: normalizeEgyptPhone(body.altPhone) } : {}),
          governorate,
          city,
          address,
          ...(body.notes?.trim() ? { notes: body.notes.trim().slice(0, 1000) } : {}),
          paymentMethod,
          ...(body.paymentReference?.trim()
            ? { paymentReference: body.paymentReference.trim().slice(0, 120) }
            : {}),
          ...(body.paymentProofUrl?.trim()
            ? { paymentProofUrl: body.paymentProofUrl.trim().slice(0, 500) }
            : {}),
          depositPaid: 0,
          items: verifiedItems,
          subtotal,
          discountAmount,
          shippingFee,
          total,
          ...(appliedCode ? { promoCode: appliedCode } : {}),
        };

        tx.set(counterRef, { lastSeq: nextSeq, updatedAt: createdAt }, { merge: true });
        tx.set(adminDb.doc(`orders/${orderId}`), order);
        return order;
      });

      await notifyNewOrder(createdOrder);
      return NextResponse.json({ order: createdOrder, mode: "server" }, { status: 201 });
    }

    // ==================== FALLBACK PATH (BEFORE FIREBASE_PRIVATE_KEY IS CONFIGURED) ====================
    // Still validates prices & totals server-side against live Firestore REST catalog!
    const orderId = formatSequentialOrderCode(1);
    const [catalog, settings, shipping, coupon] = await Promise.all([
      getServerProducts(),
      getServerSettings(),
      getServerShipping(),
      body.promoCode ? getServerCoupon(body.promoCode) : Promise.resolve(null),
    ]);
    const byId = new Map(catalog.map((p) => [p.id, p]));
    const verifiedItems: OrderItem[] = [];
    let subtotal = 0;

    for (const reqItem of body.items) {
      const prod = byId.get(reqItem.productId);
      if (!prod || !prod.active) {
        return NextResponse.json(
          { error: "One of the items in your bag is no longer available." },
          { status: 400 }
        );
      }
      const qty = Math.max(1, Math.min(20, Math.floor(Number(reqItem.qty) || 1)));
      verifiedItems.push({
        productId: prod.id,
        department: prod.department,
        nameAr: prod.nameAr || prod.nameEn,
        nameEn: prod.nameEn,
        image: prod.images[0] || "",
        variantLabel: String(reqItem.variantLabel || ""),
        qty,
        price: prod.price,
      });
      subtotal += prod.price * qty;
    }

    const { discountAmount, appliedCode } = computeCouponDiscount(
      subtotal,
      body.promoCode,
      coupon,
      settings
    );
    const afterDiscount = Math.max(0, subtotal - discountAmount);
    const shippingFee = computeShippingFee(shipping, governorate, afterDiscount);
    const total = afterDiscount + shippingFee;

    const order: Order = {
      id: orderId,
      createdAt,
      status: "new",
      source: "website",
      customerName: name,
      customerPhone: phone,
      ...(body.altPhone?.trim() ? { altPhone: normalizeEgyptPhone(body.altPhone) } : {}),
      governorate,
      city,
      address,
      ...(body.notes?.trim() ? { notes: body.notes.trim().slice(0, 1000) } : {}),
      paymentMethod,
      ...(body.paymentReference?.trim()
        ? { paymentReference: body.paymentReference.trim().slice(0, 120) }
        : {}),
      ...(body.paymentProofUrl?.trim()
        ? { paymentProofUrl: body.paymentProofUrl.trim().slice(0, 500) }
        : {}),
      depositPaid: 0,
      items: verifiedItems,
      subtotal,
      discountAmount,
      shippingFee,
      total,
      ...(appliedCode ? { promoCode: appliedCode } : {}),
    };

    await notifyNewOrder(order);
    return NextResponse.json({ order, mode: "client_persist" }, { status: 201 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.startsWith("OUT_OF_STOCK:")) {
      return NextResponse.json(
        { error: `Sorry, ${msg.replace("OUT_OF_STOCK:", "")} is currently out of stock.` },
        { status: 409 }
      );
    }
    if (msg.startsWith("PRODUCT_NOT_FOUND:") || msg.startsWith("PRODUCT_INACTIVE:")) {
      return NextResponse.json(
        { error: "One of the items in your bag is no longer available." },
        { status: 400 }
      );
    }
    await reportError(err, { route: "/api/orders" });
    return NextResponse.json(
      { error: "Unable to place order right now. Please try again." },
      { status: 500 }
    );
  }
}
