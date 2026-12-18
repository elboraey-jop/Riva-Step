export type Department = "bags" | "shoes";

export interface BagSpecs {
  dimensions: string;
  strapType: string;
  material: string;
  capacityNote: string;
}

export interface ShoeSizeStock {
  size: number;
  stock: number;
}

export interface ShoeSpecs {
  sizes: ShoeSizeStock[];
  soleType: string;
  material: string;
}

export type ProductBadge = "جديد" | "الأكثر مبيعاً" | "كمية محدودة" | "خصم" | "";

export interface Product {
  id: string;
  slug: string;
  sku: string;
  department: Department;
  nameAr: string;
  nameEn: string;
  brand: string;
  price: number;
  compareAtPrice?: number;
  images: string[];
  cutoutImage?: string;
  imagePublicId?: string;
  cutoutPublicId?: string;
  hookAnchorX?: number;
  badge?: ProductBadge;
  descriptionAr: string;
  highlightsAr: string[];
  active: boolean;
  stock: number;
  shopOrder: number;
  createdAt: string;
  bagSpecs?: BagSpecs;
  shoeSpecs?: ShoeSpecs;
}

export type EgyptRegion =
  | "القاهرة الكبرى"
  | "الدلتا"
  | "الإسكندرية والقناة"
  | "الصعيد"
  | "مدن ساحلية وحدودية";

export interface ShippingGovernorate {
  id: string;
  nameAr: string;
  region: EgyptRegion;
  fee: number;
  active: boolean;
  estimatedDays: string;
}

export interface ShippingConfig {
  freeShippingEnabled: boolean;
  freeShippingThreshold: number;
  defaultFee: number;
  estimatedDaysText: string;
  governorates: ShippingGovernorate[];
}

export interface SiteSettings {
  brandName: string;
  taglineEn: string;
  announcementText: string;
  promoCode: string;
  promoDiscountPercent: number;
  promoActive: boolean;
  codEnabled: boolean;
  instapayEnabled: boolean;
  instapayAccount: string;
  instapayName: string;
  walletEnabled: boolean;
  walletProvider: string;
  walletNumber: string;
  depositNote: string;
  phone: string;
  whatsapp: string;
  instagram: string;
  tiktok: string;
  facebook: string;
  email: string;
  workingHours: string;
}

export interface HomeMerchandising {
  heroRailProductIds: string[];
  shoesStageProductIds: string[];
  bestSellerIds: string[];
  newArrivalIds: string[];
  editorsPickIds: string[];
}

export interface LookPairing {
  id: string;
  moodAr: string;
  moodEn: string;
  subtitleAr: string;
  bagId: string;
  shoeId: string;
}

export type OrderStatus =
  | "new"
  | "confirmed"
  | "preparing"
  | "shipping"
  | "delivered"
  | "cancelled";

export type OrderSource =
  | "website"
  | "whatsapp"
  | "instagram"
  | "tiktok"
  | "phone";

export type PaymentMethod = "cod" | "instapay" | "wallet";

export interface OrderItem {
  productId: string;
  department: Department;
  nameAr: string;
  nameEn: string;
  image: string;
  variantLabel: string; // e.g., "EU 38" for shoes, or "" for standalone bags
  qty: number;
  price: number;
}

export interface Order {
  id: string;
  createdAt: string;
  status: OrderStatus;
  source: OrderSource;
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
  stockRestored?: boolean;
  depositPaid: number;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  total: number;
  promoCode?: string;
}

export interface CartItem {
  productId: string;
  department: Department;
  nameAr: string;
  nameEn: string;
  image: string;
  price: number;
  variantLabel: string;
  qty: number;
}

export interface CustomerProfile {
  name: string;
  phone: string;
  governorate: string;
}

export interface Coupon {
  code: string;
  type: "percent" | "fixed";
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  expiresAt?: string;
  active: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  message: string;
  createdAt: string;
  read: boolean;
}

export interface CustomerReview {
  id: string;
  name: string;
  city: string;
  piece: string;
  rating: number;
  quote: string;
  active: boolean;
  createdAt?: string;
}
