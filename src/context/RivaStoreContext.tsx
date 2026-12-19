"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { onAuthStateChanged } from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import {
  deleteCloudinaryImage,
  extractCloudinaryPublicId,
} from "@/lib/cloudinary";
import { trackEvent } from "@/lib/analytics";
import { getNextSequentialOrderCode } from "@/lib/validation";
import {
  batchSaveProductOrder,
  deleteCouponFromFirestore,
  deleteMessageFromFirestore,
  deleteOrderFromFirestore,
  deleteProductFromFirestore,
  deleteReviewFromFirestore,
  fetchCouponByCodeFromFirestore,
  markMessageReadInFirestore,
  saveConfigDoc,
  saveCouponToFirestore,
  saveOrderToFirestore,
  saveProductToFirestore,
  saveReviewToFirestore,
  seedFirestoreWithDefaults,
  subscribeConfigDoc,
  subscribeCoupons,
  subscribeMessages,
  subscribeOrders,
  subscribeProducts,
  subscribeReviews,
  updateOrderStatusInFirestore,
  updateProductInFirestore,
} from "@/lib/firestoreStore";
import {
  DEFAULT_WORKING_HOURS,
  SEED_SETTINGS,
  SEED_SHIPPING,
} from "@/data/seed";
import type {
  CartItem,
  ContactMessage,
  Coupon,
  CustomerProfile,
  CustomerReview,
  Department,
  HomeMerchandising,
  LookPairing,
  Order,
  OrderItem,
  OrderSource,
  OrderStatus,
  PaymentMethod,
  Product,
  ShippingConfig,
  SiteSettings,
} from "@/types/store";

const STORAGE_KEY = "riva_step_state_v5";

const EMPTY_MERCHANDISING: HomeMerchandising = {
  heroRailProductIds: [],
  shoesStageProductIds: [],
  bestSellerIds: [],
  newArrivalIds: [],
  editorsPickIds: [],
};

export const DEFAULT_REVIEWS: CustomerReview[] = [
  {
    id: "rev-1",
    name: "Nourhan M.",
    city: "Cairo",
    piece: "Riva Crescent Wine",
    rating: 5,
    quote:
      "The leather grain and champagne clasp look like a boutique piece twice the price. Arrived in two days.",
    active: true,
    createdAt: "2026-12-10T10:00:00.000Z",
  },
  {
    id: "rev-2",
    name: "Farida K.",
    city: "Alexandria",
    piece: "Adidas Samba Cream",
    rating: 5,
    quote:
      "True to EU 38 size and surprisingly light on the foot. Inspecting with the courier gave me full peace of mind.",
    active: true,
    createdAt: "2026-12-11T10:00:00.000Z",
  },
  {
    id: "rev-3",
    name: "Salma A.",
    city: "Giza",
    piece: "Ivory Quilted Chain",
    rating: 5,
    quote:
      "Packaging was pristine and the ivory shade is warm, not stark white. My favorite evening bag right now.",
    active: true,
    createdAt: "2026-12-12T10:00:00.000Z",
  },
];

const DEFAULT_COUPONS: Coupon[] = [
  {
    code: "RIVA10",
    type: "percent",
    value: 10,
    minOrder: 0,
    maxUses: 0,
    usedCount: 0,
    active: true,
  },
];

interface PersistedState {
  products: Product[];
  orders: Order[];
  shipping: ShippingConfig;
  settings: SiteSettings;
  merchandising: HomeMerchandising;
  lookPairings: LookPairing[];
  coupons: Coupon[];
  reviews: CustomerReview[];
  messages: ContactMessage[];
  cart: CartItem[];
  wishlist: string[];
  customer: CustomerProfile | null;
}

const DEFAULT_PERSISTED: PersistedState = {
  products: [],
  orders: [],
  shipping: SEED_SHIPPING,
  settings: SEED_SETTINGS,
  merchandising: EMPTY_MERCHANDISING,
  lookPairings: [],
  coupons: DEFAULT_COUPONS,
  reviews: [],
  messages: [],
  cart: [],
  wishlist: [],
  customer: null,
};

export interface PlaceOrderPayload {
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
  source?: OrderSource;
  depositPaid?: number;
}

export interface ManualOrderPayload extends PlaceOrderPayload {
  items: OrderItem[];
  discountAmount?: number;
  shippingOverride?: number;
  status?: OrderStatus;
}

interface RivaStoreContextValue {
  hydrated: boolean;
  cloudMode: "firebase" | "local";
  products: Product[];
  orders: Order[];
  ordersLimit: number;
  loadMoreOrders: () => void;
  shipping: ShippingConfig;
  settings: SiteSettings;
  merchandising: HomeMerchandising;
  lookPairings: LookPairing[];
  coupons: Coupon[];
  reviews: CustomerReview[];
  messages: ContactMessage[];
  cart: CartItem[];
  wishlist: string[];
  customer: CustomerProfile | null;

  cartCount: number;
  subtotal: number;
  discountAmount: number;
  promoCode: string;
  promoApplied: boolean;
  promoError: string;
  applyPromo: (code: string) => void;
  removePromo: () => void;
  calculateShipping: (governorateName: string, afterDiscountSubtotal?: number) => number;

  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickInspectId: string | null;
  setQuickInspectId: (id: string | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  addToCart: (product: Product, variantLabel: string, qty?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string, variantLabel: string) => void;
  updateCartQty: (productId: string, variantLabel: string, qty: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  placeOrder: (payload: PlaceOrderPayload) => Order;
  placeOrderAsync: (payload: PlaceOrderPayload) => Promise<Order>;
  findOrders: (query: string) => Order[];
  loginCustomer: (name: string, phone: string, governorate?: string) => void;
  logoutCustomer: () => void;

  addProduct: (product: Omit<Product, "id" | "createdAt">) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  toggleProductActive: (id: string) => void;

  createManualOrder: (payload: ManualOrderPayload) => Order;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  deleteOrder: (orderId: string) => void;

  updateShippingConfig: (next: ShippingConfig) => void;
  updateSiteSettings: (next: SiteSettings) => void;
  updateMerchandising: (next: HomeMerchandising) => void;
  updateDepartmentShopOrder: (department: Department, orderedIds: string[]) => void;

  saveCoupon: (coupon: Coupon) => void;
  deleteCoupon: (code: string) => void;
  saveReview: (review: CustomerReview) => void;
  deleteReview: (id: string) => void;
  markMessageRead: (id: string, read: boolean) => void;
  deleteMessage: (id: string) => void;

  seedCloudDatabase: () => Promise<void>;
  resetDemoData: () => void;
}

const RivaStoreContext = createContext<RivaStoreContextValue | undefined>(
  undefined
);

function parseShoeSize(variantLabel?: string): number | null {
  if (!variantLabel) return null;
  const m = variantLabel.match(/\d{2}/);
  return m ? Number(m[0]) : null;
}

function adjustProductsStock(
  products: Product[],
  items: OrderItem[],
  direction: -1 | 1
): Product[] {
  return products.map((p) => {
    const matched = items.filter((it) => it.productId === p.id);
    if (matched.length === 0) return p;

    if (p.department === "shoes" && p.shoeSpecs?.sizes) {
      const nextSizes = p.shoeSpecs.sizes.map((s) => ({ ...s }));
      for (const it of matched) {
        const sizeNum = parseShoeSize(it.variantLabel);
        const entry = nextSizes.find((x) => x.size === sizeNum);
        if (entry) {
          entry.stock = Math.max(0, entry.stock + direction * it.qty);
        }
      }
      const nextStock = nextSizes.reduce((acc, x) => acc + x.stock, 0);
      return {
        ...p,
        stock: nextStock,
        shoeSpecs: { ...p.shoeSpecs, sizes: nextSizes },
      };
    }

    const delta = matched.reduce((acc, it) => acc + it.qty, 0);
    return { ...p, stock: Math.max(0, p.stock + direction * delta) };
  });
}

export function RivaStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_PERSISTED);
  const [hydrated, setHydrated] = useState(false);
  const [ordersLimit, setOrdersLimit] = useState(50);

  const [promoCode, setPromoCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickInspectId, setQuickInspectId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          const LEGACY_ANNOUNCEMENT =
            "Complimentary delivery across Egypt over EGP 2,800 · Code: RIVA10 · 2–4 Days Delivery";
          const hydratedSettings = parsed.settings
            ? {
                ...SEED_SETTINGS,
                ...parsed.settings,
                workingHours:
                  parsed.settings.workingHours || DEFAULT_WORKING_HOURS,
                announcementText:
                  parsed.settings.announcementText === LEGACY_ANNOUNCEMENT
                    ? SEED_SETTINGS.announcementText
                    : parsed.settings.announcementText,
              }
            : SEED_SETTINGS;
          const normalizedProducts = Array.isArray(parsed.products)
            ? parsed.products.map((p) => ({
                ...p,
                cutoutImage: p.cutoutImage?.replace(
                  /^(\/images\/(?:bags|shoes)\/cutouts\/.+)\.png$/,
                  "$1.webp"
                ),
              }))
            : [];
          setState({
            products: normalizedProducts,
            orders:
              !isFirebaseConfigured && Array.isArray(parsed.orders)
                ? parsed.orders
                : [],
            shipping: parsed.shipping ?? SEED_SHIPPING,
            settings: hydratedSettings,
            merchandising: parsed.merchandising ?? EMPTY_MERCHANDISING,
            lookPairings: Array.isArray(parsed.lookPairings)
              ? parsed.lookPairings
              : [],
            coupons: parsed.coupons?.length ? parsed.coupons : DEFAULT_COUPONS,
            reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
            messages: !isFirebaseConfigured
              ? (parsed.messages ?? [])
              : [],
            cart: parsed.cart ?? [],
            wishlist: parsed.wishlist ?? [],
            customer: parsed.customer ?? null,
          });
        }
      } catch (e) {
        console.error("Failed to read stored Riva Step state:", e);
      } finally {
        setHydrated(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      // Never persist customer PII (orders/messages) to localStorage when the
      // cloud database is the source of truth for admin data.
      const toPersist = isFirebaseConfigured
        ? { ...state, orders: [], messages: [] }
        : state;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toPersist));
    } catch (e) {
      console.error("Failed to persist Riva Step state:", e);
    }
  }, [state, hydrated]);

  useEffect(() => {
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === STORAGE_KEY && ev.newValue) {
        try {
          const parsed = JSON.parse(ev.newValue) as PersistedState;
          setState(parsed);
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // Cloud Firestore real-time synchronization
  useEffect(() => {
    if (!hydrated || !isFirebaseConfigured) return;

    const unsubProducts = subscribeProducts((items) => {
      setState((prev) => ({ ...prev, products: items }));
    });
    const unsubShipping = subscribeConfigDoc<ShippingConfig>(
      "shipping",
      (data) => {
        setState((prev) => ({ ...prev, shipping: data }));
      }
    );
    const unsubSettings = subscribeConfigDoc<SiteSettings>(
      "settings",
      (data) => {
        setState((prev) => ({
          ...prev,
          settings: {
            ...data,
            workingHours:
              data.workingHours ||
              prev.settings.workingHours ||
              DEFAULT_WORKING_HOURS,
          },
        }));
      }
    );
    const unsubMerch = subscribeConfigDoc<HomeMerchandising>(
      "merchandising",
      (data) => {
        setState((prev) => ({ ...prev, merchandising: data }));
      }
    );
    const unsubReviews = subscribeReviews((items) => {
      setState((prev) => ({ ...prev, reviews: items }));
    });

    let unsubOrders: (() => void) | null = null;
    let unsubCoupons: (() => void) | null = null;
    let unsubMessages: (() => void) | null = null;

    const auth = getFirebaseAuth();
    const unsubAuth = auth
      ? onAuthStateChanged(auth, (fbUser) => {
          if (unsubOrders) {
            unsubOrders();
            unsubOrders = null;
          }
          if (unsubCoupons) {
            unsubCoupons();
            unsubCoupons = null;
          }
          if (unsubMessages) {
            unsubMessages();
            unsubMessages = null;
          }
          if (fbUser) {
            unsubOrders = subscribeOrders(
              (items) => {
                setState((prev) => ({ ...prev, orders: items }));
              },
              undefined,
              ordersLimit
            );
            unsubCoupons = subscribeCoupons((items) => {
              setState((prev) => ({
                ...prev,
                coupons: items.length ? items : prev.coupons,
              }));
            });
            unsubMessages = subscribeMessages((items) => {
              setState((prev) => ({ ...prev, messages: items }));
            });
          } else {
            // Clear admin-only PII from memory as soon as the admin signs out.
            setState((prev) => ({ ...prev, orders: [], messages: [] }));
          }
        })
      : null;

    return () => {
      unsubProducts();
      unsubShipping();
      unsubSettings();
      unsubMerch();
      unsubReviews();
      if (unsubOrders) unsubOrders();
      if (unsubCoupons) unsubCoupons();
      if (unsubMessages) unsubMessages();
      if (unsubAuth) unsubAuth();
    };
  }, [hydrated, ordersLimit]);

  const loadMoreOrders = useCallback(() => {
    setOrdersLimit((prev) => prev + 50);
  }, []);

  const cartCount = useMemo(
    () => state.cart.reduce((acc, item) => acc + item.qty, 0),
    [state.cart]
  );

  const subtotal = useMemo(
    () => state.cart.reduce((acc, item) => acc + item.price * item.qty, 0),
    [state.cart]
  );

  const discountAmount = useMemo(() => {
    if (!promoApplied) return 0;
    if (appliedCoupon && appliedCoupon.active) {
      if (subtotal < (appliedCoupon.minOrder || 0)) return 0;
      return appliedCoupon.type === "fixed"
        ? Math.min(subtotal, Math.round(appliedCoupon.value))
        : Math.round((subtotal * appliedCoupon.value) / 100);
    }
    if (!state.settings.promoActive) return 0;
    return Math.round((subtotal * state.settings.promoDiscountPercent) / 100);
  }, [
    promoApplied,
    appliedCoupon,
    subtotal,
    state.settings.promoActive,
    state.settings.promoDiscountPercent,
  ]);

  const applyPromo = useCallback(
    (code: string) => {
      const clean = code.trim().toUpperCase();
      if (!clean) return;

      const evaluateCoupon = (coupon: Coupon | null) => {
        if (coupon && coupon.active) {
          if (
            coupon.expiresAt &&
            new Date(coupon.expiresAt).getTime() < Date.now()
          ) {
            setPromoApplied(false);
            setAppliedCoupon(null);
            setPromoError("Promo code has expired");
            return true;
          }
          if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
            setPromoApplied(false);
            setAppliedCoupon(null);
            setPromoError("Promo code usage limit reached");
            return true;
          }
          if (coupon.minOrder > 0 && subtotal < coupon.minOrder) {
            setPromoApplied(false);
            setAppliedCoupon(null);
            setPromoError(`Minimum order EGP ${coupon.minOrder} required`);
            return true;
          }
          setPromoCode(coupon.code);
          setAppliedCoupon(coupon);
          setPromoApplied(true);
          setPromoError("");
          showToast(
            coupon.type === "fixed"
              ? `Promo ${coupon.code} applied (EGP ${coupon.value} off)`
              : `Promo ${coupon.code} applied (${coupon.value}% off)`
          );
          return true;
        }
        return false;
      };

      const localMatch = state.coupons.find((c) => c.code === clean) ?? null;
      if (evaluateCoupon(localMatch)) return;

      const checkRemoteAndLegacy = async () => {
        if (isFirebaseConfigured) {
          try {
            const remote = await fetchCouponByCodeFromFirestore(clean);
            if (evaluateCoupon(remote)) return;
          } catch {
            // fall through to legacy
          }
        }

        const target = state.settings.promoCode.trim().toUpperCase();
        if (state.settings.promoActive && target && clean === target) {
          setPromoCode(clean);
          setAppliedCoupon(null);
          setPromoApplied(true);
          setPromoError("");
          showToast(
            `Promo ${clean} applied (${state.settings.promoDiscountPercent}% off)`
          );
        } else {
          setPromoApplied(false);
          setAppliedCoupon(null);
          setPromoError("Invalid promo code");
        }
      };

      void checkRemoteAndLegacy();
    },
    [
      state.coupons,
      state.settings.promoActive,
      state.settings.promoCode,
      state.settings.promoDiscountPercent,
      subtotal,
      showToast,
    ]
  );

  const removePromo = useCallback(() => {
    setPromoCode("");
    setAppliedCoupon(null);
    setPromoApplied(false);
    setPromoError("");
  }, []);

  const calculateShipping = useCallback(
    (governorateName: string, afterDiscountSubtotal?: number) => {
      const amount =
        afterDiscountSubtotal ?? Math.max(0, subtotal - discountAmount);
      if (
        state.shipping.freeShippingEnabled &&
        amount >= state.shipping.freeShippingThreshold &&
        amount > 0
      ) {
        return 0;
      }
      const gov = state.shipping.governorates.find(
        (g) => g.nameAr === governorateName && g.active
      );
      return gov ? gov.fee : state.shipping.defaultFee;
    },
    [state.shipping, subtotal, discountAmount]
  );

  const addToCart = useCallback(
    (product: Product, variantLabel: string, qty = 1, openDrawer = true) => {
      setState((prev) => {
        const existingIndex = prev.cart.findIndex(
          (c) => c.productId === product.id && c.variantLabel === variantLabel
        );
        const nextCart = [...prev.cart];
        if (existingIndex > -1) {
          nextCart[existingIndex] = {
            ...nextCart[existingIndex],
            qty: nextCart[existingIndex].qty + qty,
          };
        } else {
          nextCart.push({
            productId: product.id,
            department: product.department,
            nameAr: product.nameAr,
            nameEn: product.nameEn,
            image:
              product.images[0] || "/images/bags/bag-burgundy-crescent.jpg",
            price: product.price,
            variantLabel,
            qty,
          });
        }
        return { ...prev, cart: nextCart };
      });
      trackEvent("AddToCart", {
        content_name: product.nameEn,
        content_ids: [product.id],
        value: product.price * qty,
        num_items: qty,
      });
      showToast(`Added "${product.nameEn}" to bag`);
      if (openDrawer) setCartOpen(true);
    },
    [showToast]
  );

  const removeFromCart = useCallback(
    (productId: string, variantLabel: string) => {
      setState((prev) => ({
        ...prev,
        cart: prev.cart.filter(
          (c) => !(c.productId === productId && c.variantLabel === variantLabel)
        ),
      }));
    },
    []
  );

  const updateCartQty = useCallback(
    (productId: string, variantLabel: string, qty: number) => {
      if (qty <= 0) {
        removeFromCart(productId, variantLabel);
        return;
      }
      setState((prev) => ({
        ...prev,
        cart: prev.cart.map((c) =>
          c.productId === productId && c.variantLabel === variantLabel
            ? { ...c, qty }
            : c
        ),
      }));
    },
    [removeFromCart]
  );

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
    removePromo();
  }, [removePromo]);

  const toggleWishlist = useCallback(
    (productId: string) => {
      setState((prev) => {
        const exists = prev.wishlist.includes(productId);
        const nextWishlist = exists
          ? prev.wishlist.filter((id) => id !== productId)
          : [productId, ...prev.wishlist];
        return { ...prev, wishlist: nextWishlist };
      });
      const exists = state.wishlist.includes(productId);
      showToast(exists ? "Removed from saved" : "Saved to wishlist");
    },
    [state.wishlist, showToast]
  );

  const isWishlisted = useCallback(
    (productId: string) => state.wishlist.includes(productId),
    [state.wishlist]
  );

  const placeOrder = useCallback(
    (payload: PlaceOrderPayload): Order => {
      const afterDiscount = Math.max(0, subtotal - discountAmount);
      const shippingFee = calculateShipping(payload.governorate, afterDiscount);
      const total = afterDiscount + shippingFee;
      const newOrder: Order = {
        id: getNextSequentialOrderCode(state.orders.map((o) => o.id)),
        createdAt: new Date().toISOString(),
        status: "new",
        source: payload.source ?? "website",
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        altPhone: payload.altPhone,
        governorate: payload.governorate,
        city: payload.city,
        address: payload.address,
        notes: payload.notes,
        paymentMethod: payload.paymentMethod,
        paymentReference: payload.paymentReference,
        paymentProofUrl: payload.paymentProofUrl,
        depositPaid: payload.depositPaid ?? 0,
        items: state.cart.map((c) => ({
          productId: c.productId,
          department: c.department,
          nameAr: c.nameAr,
          nameEn: c.nameEn,
          image: c.image,
          variantLabel: c.variantLabel,
          qty: c.qty,
          price: c.price,
        })),
        subtotal,
        discountAmount,
        shippingFee,
        total,
        promoCode: promoApplied ? promoCode : undefined,
      };
      setState((prev) => ({
        ...prev,
        products: adjustProductsStock(prev.products, newOrder.items, -1),
        orders: [newOrder, ...prev.orders],
        cart: [],
      }));
      if (isFirebaseConfigured) {
        void saveOrderToFirestore(newOrder).catch((err) => {
          console.error("Failed to sync order to Firestore:", err);
        });
      }
      removePromo();
      return newOrder;
    },
    [
      subtotal,
      discountAmount,
      calculateShipping,
      state.cart,
      state.orders,
      promoApplied,
      promoCode,
      removePromo,
    ]
  );

  const placeOrderAsync = useCallback(
    async (payload: PlaceOrderPayload): Promise<Order> => {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: payload.customerName,
          customerPhone: payload.customerPhone,
          altPhone: payload.altPhone,
          governorate: payload.governorate,
          city: payload.city,
          address: payload.address,
          notes: payload.notes,
          paymentMethod: payload.paymentMethod,
          paymentReference: payload.paymentReference,
          paymentProofUrl: payload.paymentProofUrl,
          promoCode: promoApplied ? promoCode : undefined,
          turnstileToken: payload.turnstileToken,
          items: state.cart.map((c) => ({
            productId: c.productId,
            variantLabel: c.variantLabel,
            qty: c.qty,
          })),
        }),
      });

      const data = (await res.json()) as {
        order?: Order;
        mode?: "server" | "client_persist";
        error?: string;
      };

      if (!res.ok || !data.order) {
        throw new Error(data.error || "Unable to complete order right now.");
      }

      const order = data.order;
      try {
        sessionStorage.setItem(
          `riva_last_order_${order.id}`,
          JSON.stringify(order)
        );
      } catch {
        // ignore storage quota/privacy mode errors
      }
      if (data.mode === "client_persist" && isFirebaseConfigured) {
        await saveOrderToFirestore(order);
      }

      setState((prev) => ({
        ...prev,
        products: adjustProductsStock(prev.products, order.items, -1),
        orders: [order, ...prev.orders.filter((o) => o.id !== order.id)],
        cart: [],
      }));

      trackEvent("Purchase", {
        order_id: order.id,
        value: order.total,
        content_ids: order.items.map((i) => i.productId),
        num_items: order.items.reduce((s, i) => s + i.qty, 0),
      });

      removePromo();
      return order;
    },
    [state.cart, promoApplied, promoCode, removePromo]
  );

  const findOrders = useCallback(
    (queryStr: string) => {
      const q = queryStr.trim().toLowerCase();
      if (!q) return [];
      return state.orders.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customerPhone
            .replace(/\s+/g, "")
            .includes(q.replace(/\s+/g, "")) ||
          o.customerName.toLowerCase().includes(q)
      );
    },
    [state.orders]
  );

  const loginCustomer = useCallback(
    (name: string, phone: string, governorate = "القاهرة") => {
      setState((prev) => ({
        ...prev,
        customer: { name, phone, governorate },
      }));
      showToast(`Details saved for ${name}`);
    },
    [showToast]
  );

  const logoutCustomer = useCallback(() => {
    setState((prev) => ({ ...prev, customer: null }));
    showToast("Saved details cleared");
  }, [showToast]);

  const addProduct = useCallback(
    (productData: Omit<Product, "id" | "createdAt">): Product => {
      const newProduct: Product = {
        ...productData,
        id: `${productData.department === "bags" ? "bag" : "shoe"}-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        products: [newProduct, ...prev.products],
      }));
      if (isFirebaseConfigured) {
        void saveProductToFirestore(newProduct).catch(() => {
          showToast("تعذر حفظ المنتج سحابياً");
        });
      }
      showToast(`تمت إضافة "${newProduct.nameEn}" بنجاح`);
      return newProduct;
    },
    [showToast]
  );

  const updateProduct = useCallback(
    (id: string, patch: Partial<Product>) => {
      const prevProduct = state.products.find((p) => p.id === id);
      if (prevProduct) {
        const oldMainPublicId =
          prevProduct.imagePublicId ||
          extractCloudinaryPublicId(prevProduct.images[0]);
        const newMainUrl = patch.images?.[0];
        if (
          oldMainPublicId &&
          newMainUrl &&
          newMainUrl !== prevProduct.images[0]
        ) {
          void deleteCloudinaryImage(oldMainPublicId);
        }

        const oldCutoutPublicId =
          prevProduct.cutoutPublicId ||
          extractCloudinaryPublicId(prevProduct.cutoutImage);
        if (
          oldCutoutPublicId &&
          patch.cutoutImage !== undefined &&
          patch.cutoutImage !== prevProduct.cutoutImage
        ) {
          void deleteCloudinaryImage(oldCutoutPublicId);
        }
      }

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === id ? { ...p, ...patch } : p
        ),
      }));
      if (isFirebaseConfigured) {
        void updateProductInFirestore(id, patch).catch(() => {
          showToast("تعذر تحديث المنتج سحابياً");
        });
      }
      showToast("تم تحديث بيانات المنتج");
    },
    [state.products, showToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const target = state.products.find((p) => p.id === id);
      if (target) {
        const mainPub =
          target.imagePublicId || extractCloudinaryPublicId(target.images[0]);
        const cutoutPub =
          target.cutoutPublicId ||
          extractCloudinaryPublicId(target.cutoutImage);
        if (mainPub) void deleteCloudinaryImage(mainPub);
        if (cutoutPub) void deleteCloudinaryImage(cutoutPub);
      }

      const nextMerch: HomeMerchandising = {
        heroRailProductIds: state.merchandising.heroRailProductIds.filter(
          (x) => x !== id
        ),
        shoesStageProductIds: state.merchandising.shoesStageProductIds.filter(
          (x) => x !== id
        ),
        bestSellerIds: state.merchandising.bestSellerIds.filter(
          (x) => x !== id
        ),
        newArrivalIds: state.merchandising.newArrivalIds.filter(
          (x) => x !== id
        ),
        editorsPickIds: state.merchandising.editorsPickIds.filter(
          (x) => x !== id
        ),
      };
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
        merchandising: nextMerch,
      }));
      if (isFirebaseConfigured) {
        void Promise.all([
          deleteProductFromFirestore(id),
          saveConfigDoc("merchandising", nextMerch),
        ]).catch(() => {
          showToast("تعذر حذف المنتج سحابياً");
        });
      }
      showToast("تم حذف المنتج");
    },
    [state.products, state.merchandising, showToast]
  );

  const toggleProductActive = useCallback(
    (id: string) => {
      const target = state.products.find((p) => p.id === id);
      if (!target) return;
      const nextActive = !target.active;
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          p.id === id ? { ...p, active: nextActive } : p
        ),
      }));
      if (isFirebaseConfigured) {
        void updateProductInFirestore(id, { active: nextActive }).catch(() => {
          showToast("تعذر تحديث حالة النشر سحابياً");
        });
      }
      showToast(
        nextActive ? "تم إظهار المنتج في المتجر" : "تم إخفاء المنتج من المتجر"
      );
    },
    [state.products, showToast]
  );

  const createManualOrder = useCallback(
    (payload: ManualOrderPayload): Order => {
      const sub = payload.items.reduce((acc, it) => acc + it.price * it.qty, 0);
      const disc = payload.discountAmount ?? 0;
      const afterDisc = Math.max(0, sub - disc);
      const shipFee =
        payload.shippingOverride !== undefined
          ? payload.shippingOverride
          : calculateShipping(payload.governorate, afterDisc);
      const created: Order = {
        id: getNextSequentialOrderCode(state.orders.map((o) => o.id)),
        createdAt: new Date().toISOString(),
        status: payload.status ?? "confirmed",
        source: payload.source ?? "whatsapp",
        customerName: payload.customerName,
        customerPhone: payload.customerPhone,
        altPhone: payload.altPhone,
        governorate: payload.governorate,
        city: payload.city,
        address: payload.address,
        notes: payload.notes,
        paymentMethod: payload.paymentMethod,
        paymentReference: payload.paymentReference,
        paymentProofUrl: payload.paymentProofUrl,
        depositPaid: payload.depositPaid ?? 0,
        items: payload.items,
        subtotal: sub,
        discountAmount: disc,
        shippingFee: shipFee,
        total: afterDisc + shipFee,
      };
      const updatedProducts = adjustProductsStock(
        state.products,
        created.items,
        -1
      );
      setState((prev) => ({
        ...prev,
        products: updatedProducts,
        orders: [created, ...prev.orders],
      }));
      if (isFirebaseConfigured) {
        void saveOrderToFirestore(created).catch(() => {
          showToast("تعذر حفظ الأوردر سحابياً");
        });
        // Sync updated stock for touched products
        for (const it of created.items) {
          const updatedProd = updatedProducts.find((p) => p.id === it.productId);
          if (updatedProd) {
            void updateProductInFirestore(updatedProd.id, {
              stock: updatedProd.stock,
              shoeSpecs: updatedProd.shoeSpecs,
            }).catch(() => undefined);
          }
        }
      }
      showToast(`تم إنشاء الأوردر ${created.id} بنجاح`);
      return created;
    },
    [calculateShipping, state.products, state.orders, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      const existing = state.orders.find((o) => o.id === orderId);
      const wasCancelled = existing?.status === "cancelled";
      const becomingCancelled = status === "cancelled";

      let nextProducts = state.products;
      let stockRestoredFlag = existing?.stockRestored;

      if (existing && !wasCancelled && becomingCancelled && !existing.stockRestored) {
        nextProducts = adjustProductsStock(state.products, existing.items, 1);
        stockRestoredFlag = true;
      } else if (existing && wasCancelled && !becomingCancelled && existing.stockRestored) {
        nextProducts = adjustProductsStock(state.products, existing.items, -1);
        stockRestoredFlag = false;
      }

      setState((prev) => ({
        ...prev,
        products: nextProducts,
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? { ...o, status, stockRestored: stockRestoredFlag }
            : o
        ),
      }));

      if (isFirebaseConfigured) {
        const syncStatus = async () => {
          try {
            const token = await getFirebaseAuth()?.currentUser?.getIdToken();
            if (token) {
              const res = await fetch("/api/orders/status", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ orderId, status }),
              });
              const data = (await res.json()) as { mode?: string };
              if (res.ok && data.mode === "server") return;
            }
            await updateOrderStatusInFirestore(orderId, status);
            if (existing && nextProducts !== state.products) {
              for (const it of existing.items) {
                const updatedProd = nextProducts.find(
                  (p) => p.id === it.productId
                );
                if (updatedProd) {
                  await updateProductInFirestore(updatedProd.id, {
                    stock: updatedProd.stock,
                    shoeSpecs: updatedProd.shoeSpecs,
                  });
                }
              }
            }
          } catch {
            showToast("تعذر تحديث حالة الأوردر سحابياً");
          }
        };
        void syncStatus();
      }
      showToast(`تم تحديث حالة الأوردر ${orderId}`);
    },
    [state.orders, state.products, showToast]
  );

  const deleteOrder = useCallback(
    (orderId: string) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== orderId),
      }));
      if (isFirebaseConfigured) {
        void deleteOrderFromFirestore(orderId).catch(() => {
          showToast("تعذر حذف الأوردر سحابياً");
        });
      }
      showToast(`تم حذف الأوردر ${orderId}`);
    },
    [showToast]
  );

  const updateShippingConfig = useCallback(
    (next: ShippingConfig) => {
      setState((prev) => ({ ...prev, shipping: next }));
      if (isFirebaseConfigured) {
        void saveConfigDoc("shipping", next).catch(() => {
          showToast("تعذر حفظ أسعار الشحن سحابياً");
        });
      }
      showToast("تم حفظ إعدادات وأسعار الشحن");
    },
    [showToast]
  );

  const updateSiteSettings = useCallback(
    (next: SiteSettings) => {
      const normalized: SiteSettings = {
        ...next,
        workingHours:
          next.workingHours?.trim() || DEFAULT_WORKING_HOURS,
      };
      setState((prev) => ({ ...prev, settings: normalized }));
      if (isFirebaseConfigured) {
        void saveConfigDoc("settings", normalized).catch(() => {
          showToast("تعذر حفظ الإعدادات سحابياً");
        });
      }
      showToast("تم حفظ بيانات السايت والدفع والسوشيال");
    },
    [showToast]
  );

  const updateMerchandising = useCallback(
    (next: HomeMerchandising) => {
      setState((prev) => ({ ...prev, merchandising: next }));
      if (isFirebaseConfigured) {
        void saveConfigDoc("merchandising", next).catch(() => {
          showToast("تعذر حفظ ترتيب العرض سحابياً");
        });
      }
      showToast("تم تحديث أماكن العرض بالصفحة الرئيسية");
    },
    [showToast]
  );

  const updateDepartmentShopOrder = useCallback(
    (department: Department, orderedIds: string[]) => {
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => {
          if (p.department !== department) return p;
          const idx = orderedIds.indexOf(p.id);
          return idx === -1 ? p : { ...p, shopOrder: idx + 1 };
        }),
      }));
      if (isFirebaseConfigured) {
        const updates = orderedIds.map((id, idx) => ({
          id,
          shopOrder: idx + 1,
        }));
        void batchSaveProductOrder(updates).catch(() => {
          showToast("تعذر حفظ الترتيب سحابياً");
        });
      }
      showToast(
        department === "bags"
          ? "تم حفظ الترتيب الافتراضي للشنط في الشوب"
          : "تم حفظ الترتيب الافتراضي للشوزات في الشوب"
      );
    },
    [showToast]
  );

  const saveCoupon = useCallback(
    (coupon: Coupon) => {
      const normalized: Coupon = {
        ...coupon,
        code: coupon.code.trim().toUpperCase(),
      };
      setState((prev) => {
        const exists = prev.coupons.some((c) => c.code === normalized.code);
        return {
          ...prev,
          coupons: exists
            ? prev.coupons.map((c) =>
                c.code === normalized.code ? normalized : c
              )
            : [normalized, ...prev.coupons],
        };
      });
      if (isFirebaseConfigured) {
        void saveCouponToFirestore(normalized).catch(() => {
          showToast("تعذر حفظ الكوبون سحابياً");
        });
      }
      showToast(`تم حفظ كود الخصم ${normalized.code}`);
    },
    [showToast]
  );

  const deleteCoupon = useCallback(
    (code: string) => {
      const clean = code.trim().toUpperCase();
      setState((prev) => ({
        ...prev,
        coupons: prev.coupons.filter((c) => c.code !== clean),
      }));
      if (isFirebaseConfigured) {
        void deleteCouponFromFirestore(clean).catch(() => {
          showToast("تعذر حذف الكوبون سحابياً");
        });
      }
      showToast(`تم حذف كود الخصم ${clean}`);
    },
    [showToast]
  );

  const saveReview = useCallback(
    (review: CustomerReview) => {
      setState((prev) => {
        const exists = prev.reviews.some((r) => r.id === review.id);
        return {
          ...prev,
          reviews: exists
            ? prev.reviews.map((r) => (r.id === review.id ? review : r))
            : [review, ...prev.reviews],
        };
      });
      if (isFirebaseConfigured) {
        void saveReviewToFirestore(review).catch(() => {
          showToast("تعذر حفظ التقييم سحابياً");
        });
      }
      showToast("تم حفظ رأي العميلة");
    },
    [showToast]
  );

  const deleteReview = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== id),
      }));
      if (isFirebaseConfigured) {
        void deleteReviewFromFirestore(id).catch(() => {
          showToast("تعذر حذف التقييم سحابياً");
        });
      }
      showToast("تم حذف التقييم");
    },
    [showToast]
  );

  const markMessageRead = useCallback(
    (id: string, read: boolean) => {
      setState((prev) => ({
        ...prev,
        messages: prev.messages.map((m) => (m.id === id ? { ...m, read } : m)),
      }));
      if (isFirebaseConfigured) {
        void markMessageReadInFirestore(id, read).catch(() => {
          showToast("تعذر تحديث حالة الرسالة سحابياً");
        });
      }
      showToast(
        read ? "تم تعليم الرسالة كمقروءة" : "تم تعليم الرسالة كغير مقروءة"
      );
    },
    [showToast]
  );

  const deleteMessage = useCallback(
    (id: string) => {
      setState((prev) => ({
        ...prev,
        messages: prev.messages.filter((m) => m.id !== id),
      }));
      if (isFirebaseConfigured) {
        void deleteMessageFromFirestore(id).catch(() => undefined);
      }
      showToast("تم حذف الرسالة");
    },
    [showToast]
  );

  const seedCloudDatabase = useCallback(async () => {
    await seedFirestoreWithDefaults({
      products: state.products,
      orders: state.orders,
      shipping: state.shipping,
      settings: state.settings,
      merchandising: state.merchandising,
    });
    for (const c of state.coupons) {
      await saveCouponToFirestore(c);
    }
    for (const r of state.reviews) {
      await saveReviewToFirestore(r);
    }
    showToast("تمت مزامنة البيانات بنجاح مع قاعدة البيانات السحابية");
  }, [
    state.products,
    state.orders,
    state.shipping,
    state.settings,
    state.merchandising,
    state.coupons,
    state.reviews,
    showToast,
  ]);

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_PERSISTED);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    showToast("تمت استعادة البيانات الافتراضية لمتجر Riva Step");
  }, [showToast]);

  const value: RivaStoreContextValue = {
    hydrated,
    cloudMode: isFirebaseConfigured ? "firebase" : "local",
    products: state.products,
    orders: state.orders,
    ordersLimit,
    loadMoreOrders,
    shipping: state.shipping,
    settings: state.settings,
    merchandising: state.merchandising,
    lookPairings: state.lookPairings,
    coupons: state.coupons,
    reviews: state.reviews,
    messages: state.messages,
    cart: state.cart,
    wishlist: state.wishlist,
    customer: state.customer,
    cartCount,
    subtotal,
    discountAmount,
    promoCode,
    promoApplied,
    promoError,
    applyPromo,
    removePromo,
    calculateShipping,
    cartOpen,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    quickInspectId,
    setQuickInspectId,
    toastMessage,
    showToast,
    addToCart,
    removeFromCart,
    updateCartQty,
    clearCart,
    toggleWishlist,
    isWishlisted,
    placeOrder,
    placeOrderAsync,
    findOrders,
    loginCustomer,
    logoutCustomer,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductActive,
    createManualOrder,
    updateOrderStatus,
    deleteOrder,
    updateShippingConfig,
    updateSiteSettings,
    updateMerchandising,
    updateDepartmentShopOrder,
    saveCoupon,
    deleteCoupon,
    saveReview,
    deleteReview,
    markMessageRead,
    deleteMessage,
    seedCloudDatabase,
    resetDemoData,
  };

  return (
    <RivaStoreContext.Provider value={value}>
      {children}
    </RivaStoreContext.Provider>
  );
}

export function useRivaStore() {
  const ctx = useContext(RivaStoreContext);
  if (!ctx) {
    throw new Error("useRivaStore must be used inside RivaStoreProvider");
  }
  return ctx;
}
