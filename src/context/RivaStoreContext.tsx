"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  onAuthStateChanged,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import {
  batchSaveProductOrder,
  deleteOrderFromFirestore,
  deleteProductFromFirestore,
  saveConfigDoc,
  saveOrderToFirestore,
  saveProductToFirestore,
  seedFirestoreWithDefaults,
  subscribeConfigDoc,
  subscribeOrders,
  subscribeProducts,
  updateOrderStatusInFirestore,
  updateProductInFirestore,
} from "@/lib/firestoreStore";
import {
  SEED_LOOK_PAIRINGS,
  SEED_MERCHANDISING,
  SEED_ORDERS,
  SEED_PRODUCTS,
  SEED_SETTINGS,
  SEED_SHIPPING,
} from "@/data/seed";
import type {
  CartItem,
  CustomerProfile,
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

const STORAGE_KEY = "riva_step_state_v4";

interface PersistedState {
  products: Product[];
  orders: Order[];
  shipping: ShippingConfig;
  settings: SiteSettings;
  merchandising: HomeMerchandising;
  lookPairings: LookPairing[];
  cart: CartItem[];
  wishlist: string[];
  customer: CustomerProfile | null;
}

const DEFAULT_PERSISTED: PersistedState = {
  products: SEED_PRODUCTS,
  orders: SEED_ORDERS,
  shipping: SEED_SHIPPING,
  settings: SEED_SETTINGS,
  merchandising: SEED_MERCHANDISING,
  lookPairings: SEED_LOOK_PAIRINGS,
  cart: [],
  wishlist: ["bag-riva-crescent-burgundy", "shoe-adidas-samba-cream"],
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
  shipping: ShippingConfig;
  settings: SiteSettings;
  merchandising: HomeMerchandising;
  lookPairings: LookPairing[];
  cart: CartItem[];
  wishlist: string[];
  customer: CustomerProfile | null;

  // Derived cart metrics
  cartCount: number;
  subtotal: number;
  discountAmount: number;
  promoCode: string;
  promoApplied: boolean;
  promoError: string;
  applyPromo: (code: string) => void;
  removePromo: () => void;
  calculateShipping: (governorateName: string, afterDiscountSubtotal?: number) => number;

  // Cart & UI state
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  quickInspectId: string | null;
  setQuickInspectId: (id: string | null) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Storefront actions
  addToCart: (product: Product, variantLabel: string, qty?: number, openDrawer?: boolean) => void;
  removeFromCart: (productId: string, variantLabel: string) => void;
  updateCartQty: (productId: string, variantLabel: string, qty: number) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string) => void;
  isWishlisted: (productId: string) => boolean;
  placeOrder: (payload: PlaceOrderPayload) => Order;
  findOrders: (query: string) => Order[];
  loginCustomer: (name: string, phone: string, governorate?: string) => void;
  logoutCustomer: () => void;

  // Admin actions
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
  seedCloudDatabase: () => Promise<void>;
  resetDemoData: () => void;
}

const RivaStoreContext = createContext<RivaStoreContextValue | undefined>(undefined);

export function RivaStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_PERSISTED);
  const [hydrated, setHydrated] = useState(false);

  const [promoCode, setPromoCode] = useState("");
  const [promoApplied, setPromoApplied] = useState(false);
  const [promoError, setPromoError] = useState("");

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickInspectId, setQuickInspectId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  useEffect(() => {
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
              announcementText:
                parsed.settings.announcementText === LEGACY_ANNOUNCEMENT
                  ? SEED_SETTINGS.announcementText
                  : parsed.settings.announcementText,
            }
          : SEED_SETTINGS;
        const normalizedProducts = parsed.products?.length
          ? parsed.products.map((p) => ({
              ...p,
              cutoutImage: p.cutoutImage?.replace(
                /^(\/images\/(?:bags|shoes)\/cutouts\/.+)\.png$/,
                "$1.webp"
              ),
            }))
          : SEED_PRODUCTS;
        setState({
          products: normalizedProducts,
          orders: parsed.orders ? parsed.orders : SEED_ORDERS,
          shipping: parsed.shipping ?? SEED_SHIPPING,
          settings: hydratedSettings,
          merchandising: parsed.merchandising ?? SEED_MERCHANDISING,
          lookPairings: parsed.lookPairings ?? SEED_LOOK_PAIRINGS,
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
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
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

  // Cloud Firestore real-time synchronization (when Firebase env vars are configured)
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
        setState((prev) => ({ ...prev, settings: data }));
      }
    );
    const unsubMerch = subscribeConfigDoc<HomeMerchandising>(
      "merchandising",
      (data) => {
        setState((prev) => ({ ...prev, merchandising: data }));
      }
    );

    let unsubOrders: (() => void) | null = null;
    const auth = getFirebaseAuth();
    const unsubAuth = auth
      ? onAuthStateChanged(auth, (fbUser) => {
          if (unsubOrders) {
            unsubOrders();
            unsubOrders = null;
          }
          if (fbUser) {
            unsubOrders = subscribeOrders((items) => {
              setState((prev) => ({ ...prev, orders: items }));
            });
          }
        })
      : null;

    return () => {
      unsubProducts();
      unsubShipping();
      unsubSettings();
      unsubMerch();
      if (unsubOrders) unsubOrders();
      if (unsubAuth) unsubAuth();
    };
  }, [hydrated]);

  const cartCount = useMemo(
    () => state.cart.reduce((acc, item) => acc + item.qty, 0),
    [state.cart]
  );

  const subtotal = useMemo(
    () => state.cart.reduce((acc, item) => acc + item.price * item.qty, 0),
    [state.cart]
  );

  const discountAmount = useMemo(() => {
    if (!promoApplied || !state.settings.promoActive) return 0;
    return Math.round((subtotal * state.settings.promoDiscountPercent) / 100);
  }, [promoApplied, subtotal, state.settings.promoActive, state.settings.promoDiscountPercent]);

  const applyPromo = useCallback(
    (code: string) => {
      const clean = code.trim().toUpperCase();
      const target = state.settings.promoCode.trim().toUpperCase();
      if (!state.settings.promoActive || !target) {
        setPromoError("No active promo code");
        return;
      }
      if (clean === target) {
        setPromoCode(clean);
        setPromoApplied(true);
        setPromoError("");
        showToast(`Promo ${clean} applied (${state.settings.promoDiscountPercent}% off)`);
      } else {
        setPromoApplied(false);
        setPromoError("Invalid promo code");
      }
    },
    [state.settings.promoActive, state.settings.promoCode, state.settings.promoDiscountPercent, showToast]
  );

  const removePromo = useCallback(() => {
    setPromoCode("");
    setPromoApplied(false);
    setPromoError("");
  }, []);

  const calculateShipping = useCallback(
    (governorateName: string, afterDiscountSubtotal?: number) => {
      const amount = afterDiscountSubtotal ?? Math.max(0, subtotal - discountAmount);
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
            image: product.images[0] || "/images/bags/bag-burgundy-crescent.jpg",
            price: product.price,
            variantLabel,
            qty,
          });
        }
        return { ...prev, cart: nextCart };
      });
      showToast(`Added "${product.nameEn}" to bag`);
      if (openDrawer) setCartOpen(true);
    },
    [showToast]
  );

  const removeFromCart = useCallback((productId: string, variantLabel: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter(
        (c) => !(c.productId === productId && c.variantLabel === variantLabel)
      ),
    }));
  }, []);

  const updateCartQty = useCallback(
    (productId: string, variantLabel: string, qty: number) => {
      if (qty <= 0) {
        removeFromCart(productId, variantLabel);
        return;
      }
      setState((prev) => ({
        ...prev,
        cart: prev.cart.map((c) =>
          c.productId === productId && c.variantLabel === variantLabel ? { ...c, qty } : c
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

  const nextOrderId = useCallback((ordersList: Order[]) => {
    const nums = ordersList
      .map((o) => parseInt(o.id.replace(/\D/g, ""), 10))
      .filter((n) => !Number.isNaN(n));
    const maxNum = nums.length ? Math.max(...nums) : 1041;
    return `RV-${maxNum + 1}`;
  }, []);

  const placeOrder = useCallback(
    (payload: PlaceOrderPayload): Order => {
      const afterDiscount = Math.max(0, subtotal - discountAmount);
      const shippingFee = calculateShipping(payload.governorate, afterDiscount);
      const total = afterDiscount + shippingFee;
      const newOrder: Order = {
        id: nextOrderId(state.orders),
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
      nextOrderId,
      state.orders,
      state.cart,
      promoApplied,
      promoCode,
      removePromo,
    ]
  );

  const findOrders = useCallback(
    (query: string) => {
      const q = query.trim().toLowerCase();
      if (!q) return [];
      return state.orders.filter(
        (o) =>
          o.id.toLowerCase().includes(q) ||
          o.customerPhone.replace(/\s+/g, "").includes(q.replace(/\s+/g, "")) ||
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
      showToast(`Welcome, ${name}`);
    },
    [showToast]
  );

  const logoutCustomer = useCallback(() => {
    setState((prev) => ({ ...prev, customer: null }));
    showToast("Signed out");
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
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
      if (isFirebaseConfigured) {
        void updateProductInFirestore(id, patch).catch(() => {
          showToast("تعذر تحديث المنتج سحابياً");
        });
      }
      showToast("تم تحديث بيانات المنتج");
    },
    [showToast]
  );

  const deleteProduct = useCallback(
    (id: string) => {
      const nextMerch: HomeMerchandising = {
        heroRailProductIds: state.merchandising.heroRailProductIds.filter((x) => x !== id),
        shoesStageProductIds: state.merchandising.shoesStageProductIds.filter((x) => x !== id),
        bestSellerIds: state.merchandising.bestSellerIds.filter((x) => x !== id),
        newArrivalIds: state.merchandising.newArrivalIds.filter((x) => x !== id),
        editorsPickIds: state.merchandising.editorsPickIds.filter((x) => x !== id),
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
    [state.merchandising, showToast]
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
        id: nextOrderId(state.orders),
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
        depositPaid: payload.depositPaid ?? 0,
        items: payload.items,
        subtotal: sub,
        discountAmount: disc,
        shippingFee: shipFee,
        total: afterDisc + shipFee,
      };
      setState((prev) => ({
        ...prev,
        orders: [created, ...prev.orders],
      }));
      if (isFirebaseConfigured) {
        void saveOrderToFirestore(created).catch(() => {
          showToast("تعذر حفظ الأوردر سحابياً");
        });
      }
      showToast(`تم إنشاء الأوردر ${created.id} بنجاح`);
      return created;
    },
    [calculateShipping, nextOrderId, state.orders, showToast]
  );

  const updateOrderStatus = useCallback(
    (orderId: string, status: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
      if (isFirebaseConfigured) {
        void updateOrderStatusInFirestore(orderId, status).catch(() => {
          showToast("تعذر تحديث حالة الأوردر سحابياً");
        });
      }
      showToast(`تم تحديث حالة الأوردر ${orderId}`);
    },
    [showToast]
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
      setState((prev) => ({ ...prev, settings: next }));
      if (isFirebaseConfigured) {
        void saveConfigDoc("settings", next).catch(() => {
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
        const updates = orderedIds.map((id, idx) => ({ id, shopOrder: idx + 1 }));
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

  const seedCloudDatabase = useCallback(async () => {
    await seedFirestoreWithDefaults({
      products: state.products,
      orders: state.orders,
      shipping: state.shipping,
      settings: state.settings,
      merchandising: state.merchandising,
    });
    showToast("تمت مزامنة البيانات بنجاح مع قاعدة البيانات السحابية");
  }, [
    state.products,
    state.orders,
    state.shipping,
    state.settings,
    state.merchandising,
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
    shipping: state.shipping,
    settings: state.settings,
    merchandising: state.merchandising,
    lookPairings: state.lookPairings,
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
    seedCloudDatabase,
    resetDemoData,
  };

  return (
    <RivaStoreContext.Provider value={value}>{children}</RivaStoreContext.Provider>
  );
}

export function useRivaStore() {
  const ctx = useContext(RivaStoreContext);
  if (!ctx) {
    throw new Error("useRivaStore must be used inside RivaStoreProvider");
  }
  return ctx;
}
