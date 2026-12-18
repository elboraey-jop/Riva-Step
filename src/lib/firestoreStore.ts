"use client";

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type Unsubscribe,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase";
import type {
  HomeMerchandising,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  ProductBadge,
  ShippingConfig,
  SiteSettings,
} from "@/types/store";

const VALID_BADGES = new Set<ProductBadge>([
  "جديد",
  "الأكثر مبيعاً",
  "كمية محدودة",
  "خصم",
  "",
]);

const VALID_ORDER_STATUS = new Set<OrderStatus>([
  "new",
  "confirmed",
  "preparing",
  "shipping",
  "delivered",
  "cancelled",
]);

const VALID_PAYMENTS = new Set(["cod", "instapay", "wallet"]);
const VALID_SOURCES = new Set([
  "website",
  "whatsapp",
  "instagram",
  "tiktok",
  "phone",
]);

const ALLOWED_PRODUCT_PATCH_KEYS = new Set([
  "slug",
  "sku",
  "department",
  "nameAr",
  "nameEn",
  "brand",
  "price",
  "compareAtPrice",
  "images",
  "cutoutImage",
  "hookAnchorX",
  "badge",
  "descriptionAr",
  "highlightsAr",
  "active",
  "stock",
  "shopOrder",
  "updatedAt",
  "bagSpecs",
  "shoeSpecs",
]);

export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefined(v);
      }
    }
    return out as T;
  }
  return value;
}

function sanitizeProductForFirestore(p: Product): Product {
  const safeBadge =
    p.badge && VALID_BADGES.has(p.badge) ? p.badge : "";

  const sanitized: Product = {
    id: String(p.id),
    slug: String(p.slug || p.id),
    sku: String(p.sku || `RV-${p.id}`),
    department: p.department === "shoes" ? "shoes" : "bags",
    nameAr: String(p.nameAr || p.nameEn || "Riva Step Piece").slice(0, 200),
    nameEn: String(p.nameEn || p.nameAr || "Riva Step Piece").slice(0, 200),
    brand: String(p.brand || "Riva Step").slice(0, 120),
    price: Math.max(0, Number(p.price) || 0),
    compareAtPrice:
      typeof p.compareAtPrice === "number" && p.compareAtPrice >= 0
        ? p.compareAtPrice
        : undefined,
    images: Array.isArray(p.images) ? p.images.slice(0, 20).map(String) : [],
    cutoutImage:
      typeof p.cutoutImage === "string" && p.cutoutImage.length <= 300000
        ? p.cutoutImage
        : undefined,
    hookAnchorX:
      typeof p.hookAnchorX === "number"
        ? Math.min(100, Math.max(0, p.hookAnchorX))
        : undefined,
    badge: safeBadge,
    descriptionAr: String(p.descriptionAr || "").slice(0, 5000),
    highlightsAr: Array.isArray(p.highlightsAr)
      ? p.highlightsAr.slice(0, 20).map(String)
      : [],
    active: Boolean(p.active),
    stock: Math.max(0, Number(p.stock) || 0),
    shopOrder: Math.max(0, Number(p.shopOrder) || 0),
    createdAt: String(p.createdAt || new Date().toISOString()),
    bagSpecs:
      p.department === "bags" && p.bagSpecs
        ? {
            dimensions: String(p.bagSpecs.dimensions || ""),
            strapType: String(p.bagSpecs.strapType || ""),
            material: String(p.bagSpecs.material || ""),
            capacityNote: String(p.bagSpecs.capacityNote || ""),
          }
        : undefined,
    shoeSpecs:
      p.department === "shoes" && p.shoeSpecs
        ? {
            sizes: Array.isArray(p.shoeSpecs.sizes)
              ? p.shoeSpecs.sizes.slice(0, 30).map((s) => ({
                  size: Number(s.size) || 38,
                  stock: Math.max(0, Number(s.stock) || 0),
                }))
              : [],
            soleType: String(p.shoeSpecs.soleType || ""),
            material: String(p.shoeSpecs.material || ""),
          }
        : undefined,
  };

  return stripUndefined(sanitized);
}

function sanitizeOrderItem(it: OrderItem): OrderItem {
  return stripUndefined({
    productId: String(it.productId || ""),
    department: it.department === "shoes" ? "shoes" : "bags",
    nameAr: String(it.nameAr || it.nameEn || ""),
    nameEn: String(it.nameEn || it.nameAr || ""),
    image: String(it.image || ""),
    variantLabel: String(it.variantLabel || ""),
    qty: Math.max(1, Math.min(100, Number(it.qty) || 1)),
    price: Math.max(0, Number(it.price) || 0),
  });
}

function sanitizeOrderForFirestore(o: Order): Order {
  const safeStatus = VALID_ORDER_STATUS.has(o.status) ? o.status : "new";
  const safePayment = VALID_PAYMENTS.has(o.paymentMethod)
    ? o.paymentMethod
    : "cod";
  const safeSource = VALID_SOURCES.has(o.source) ? o.source : "website";

  const sanitized: Order = {
    id: String(o.id),
    createdAt: String(o.createdAt || new Date().toISOString()),
    status: safeStatus,
    source: safeSource,
    customerName: String(o.customerName || "عميلة").slice(0, 120),
    customerPhone: String(o.customerPhone || "01000000000").slice(0, 20),
    altPhone: o.altPhone ? String(o.altPhone).slice(0, 20) : undefined,
    governorate: String(o.governorate || "القاهرة").slice(0, 80),
    city: String(o.city || "").slice(0, 100),
    address: String(o.address || "").slice(0, 500),
    notes: o.notes ? String(o.notes).slice(0, 1000) : undefined,
    paymentMethod: safePayment,
    depositPaid: Math.max(0, Number(o.depositPaid) || 0),
    items: (Array.isArray(o.items) ? o.items : []).slice(0, 50).map(sanitizeOrderItem),
    subtotal: Math.max(0, Number(o.subtotal) || 0),
    discountAmount: Math.max(0, Number(o.discountAmount) || 0),
    shippingFee: Math.max(0, Number(o.shippingFee) || 0),
    total: Math.max(0, Number(o.total) || 0),
    promoCode: o.promoCode ? String(o.promoCode).slice(0, 40) : undefined,
  };

  return stripUndefined(sanitized);
}

function sanitizeShippingForFirestore(s: ShippingConfig): ShippingConfig {
  return stripUndefined({
    freeShippingEnabled: Boolean(s.freeShippingEnabled),
    freeShippingThreshold: Math.max(0, Number(s.freeShippingThreshold) || 0),
    defaultFee: Math.max(0, Number(s.defaultFee) || 0),
    estimatedDaysText: String(s.estimatedDaysText || "").slice(0, 500),
    governorates: Array.isArray(s.governorates) ? s.governorates.slice(0, 50) : [],
  });
}

function sanitizeSettingsForFirestore(s: SiteSettings): SiteSettings {
  return stripUndefined({
    brandName: String(s.brandName || "Riva Step").slice(0, 120),
    taglineEn: String(s.taglineEn || "").slice(0, 200),
    announcementText: String(s.announcementText || "").slice(0, 500),
    promoCode: String(s.promoCode || "").slice(0, 40),
    promoDiscountPercent: Math.min(100, Math.max(0, Number(s.promoDiscountPercent) || 0)),
    promoActive: Boolean(s.promoActive),
    codEnabled: Boolean(s.codEnabled),
    instapayEnabled: Boolean(s.instapayEnabled),
    instapayAccount: String(s.instapayAccount || "").slice(0, 120),
    instapayName: String(s.instapayName || "").slice(0, 120),
    walletEnabled: Boolean(s.walletEnabled),
    walletProvider: String(s.walletProvider || "").slice(0, 120),
    walletNumber: String(s.walletNumber || "").slice(0, 40),
    depositNote: String(s.depositNote || "").slice(0, 1000),
    phone: String(s.phone || "").slice(0, 30),
    whatsapp: String(s.whatsapp || "").slice(0, 30),
    instagram: String(s.instagram || "").slice(0, 300),
    tiktok: String(s.tiktok || "").slice(0, 300),
    facebook: String(s.facebook || "").slice(0, 300),
    email: String(s.email || "").slice(0, 160),
    workingHours: String(s.workingHours || "").slice(0, 300),
  });
}

function sanitizeMerchandisingForFirestore(
  m: HomeMerchandising
): HomeMerchandising {
  return {
    heroRailProductIds: (Array.isArray(m.heroRailProductIds) ? m.heroRailProductIds : []).slice(0, 50).map(String),
    shoesStageProductIds: (Array.isArray(m.shoesStageProductIds) ? m.shoesStageProductIds : []).slice(0, 50).map(String),
    bestSellerIds: (Array.isArray(m.bestSellerIds) ? m.bestSellerIds : []).slice(0, 50).map(String),
    newArrivalIds: (Array.isArray(m.newArrivalIds) ? m.newArrivalIds : []).slice(0, 50).map(String),
    editorsPickIds: (Array.isArray(m.editorsPickIds) ? m.editorsPickIds : []).slice(0, 50).map(String),
  };
}

export function subscribeProducts(
  onData: (products: Product[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};
  return onSnapshot(
    collection(db, "products"),
    (snap) => {
      if (snap.empty) return;
      const items = snap.docs
        .map((d) => d.data() as Product)
        .sort((a, b) => a.shopOrder - b.shopOrder);
      onData(items);
    },
    (err) => onError?.(err)
  );
}

export function subscribeOrders(
  onData: (orders: Order[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};
  return onSnapshot(
    collection(db, "orders"),
    (snap) => {
      if (snap.empty) return;
      const items = snap.docs
        .map((d) => d.data() as Order)
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
      onData(items);
    },
    (err) => onError?.(err)
  );
}

export function subscribeConfigDoc<T>(
  docId: "shipping" | "settings" | "merchandising",
  onData: (data: T) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirebaseDb();
  if (!db) return () => {};
  return onSnapshot(
    doc(db, "config", docId),
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as T);
      }
    },
    (err) => onError?.(err)
  );
}

export async function fetchOrderByIdFromFirestore(
  orderId: string
): Promise<Order | null> {
  const db = getFirebaseDb();
  if (!db) return null;
  const cleanId = orderId.trim().toUpperCase();
  if (!cleanId) return null;
  const snap = await getDoc(doc(db, "orders", cleanId));
  return snap.exists() ? (snap.data() as Order) : null;
}

export async function saveProductToFirestore(product: Product): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const safe = sanitizeProductForFirestore(product);
  await setDoc(doc(db, "products", safe.id), safe);
}

export async function updateProductInFirestore(
  id: string,
  patch: Partial<Product>
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const filtered: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (ALLOWED_PRODUCT_PATCH_KEYS.has(k) && v !== undefined) {
      if (k === "badge") {
        filtered[k] = VALID_BADGES.has(v as ProductBadge) ? v : "";
      } else {
        filtered[k] = stripUndefined(v);
      }
    }
  }
  await updateDoc(doc(db, "products", id), filtered);
}

export async function deleteProductFromFirestore(id: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, "products", id));
}

export async function batchSaveProductOrder(
  updates: { id: string; shopOrder: number }[]
): Promise<void> {
  const db = getFirebaseDb();
  if (!db || updates.length === 0) return;
  const batch = writeBatch(db);
  for (const u of updates) {
    batch.update(doc(db, "products", u.id), {
      shopOrder: Math.max(0, Number(u.shopOrder) || 0),
    });
  }
  await batch.commit();
}

export async function saveOrderToFirestore(order: Order): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const safe = sanitizeOrderForFirestore(order);
  await setDoc(doc(db, "orders", safe.id), safe);
}

export async function updateOrderStatusInFirestore(
  orderId: string,
  status: OrderStatus
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const safeStatus = VALID_ORDER_STATUS.has(status) ? status : "new";
  await updateDoc(doc(db, "orders", orderId), { status: safeStatus });
}

export async function deleteOrderFromFirestore(orderId: string): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  await deleteDoc(doc(db, "orders", orderId));
}

export async function saveConfigDoc(
  docId: "shipping" | "settings" | "merchandising",
  data: ShippingConfig | SiteSettings | HomeMerchandising
): Promise<void> {
  const db = getFirebaseDb();
  if (!db) return;
  const safe =
    docId === "shipping"
      ? sanitizeShippingForFirestore(data as ShippingConfig)
      : docId === "settings"
        ? sanitizeSettingsForFirestore(data as SiteSettings)
        : sanitizeMerchandisingForFirestore(data as HomeMerchandising);
  await setDoc(doc(db, "config", docId), safe);
}

export async function seedFirestoreWithDefaults(payload: {
  products: Product[];
  orders: Order[];
  shipping: ShippingConfig;
  settings: SiteSettings;
  merchandising: HomeMerchandising;
}): Promise<void> {
  const db = getFirebaseDb();
  if (!db) throw new Error("Firebase is not configured");

  const batch = writeBatch(db);
  for (const p of payload.products) {
    const safeP = sanitizeProductForFirestore(p);
    batch.set(doc(db, "products", safeP.id), safeP);
  }
  for (const o of payload.orders) {
    const safeO = sanitizeOrderForFirestore(o);
    batch.set(doc(db, "orders", safeO.id), safeO);
  }
  batch.set(
    doc(db, "config", "shipping"),
    sanitizeShippingForFirestore(payload.shipping)
  );
  batch.set(
    doc(db, "config", "settings"),
    sanitizeSettingsForFirestore(payload.settings)
  );
  batch.set(
    doc(db, "config", "merchandising"),
    sanitizeMerchandisingForFirestore(payload.merchandising)
  );
  await batch.commit();
}
