"use client";

import React, { useMemo, useState } from "react";
import {
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Footprints,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import type { Department, Product, ShoeSizeStock } from "@/types/store";

type AdminProductTab = "bags" | "shoes" | "all";

const DEFAULT_SHOE_SIZES: ShoeSizeStock[] = [36, 37, 38, 39, 40, 41].map(
  (size) => ({ size, stock: 3 })
);

export default function AdminProductsPage() {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductActive,
    showToast,
  } = useRivaStore();

  const [tab, setTab] = useState<AdminProductTab>("bags");
  const [query, setQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pendingDeleteProduct, setPendingDeleteProduct] =
    useState<Product | null>(null);
  const [dept, setDept] = useState<Department>("bags");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("Riva Atelier");
  const [price, setPrice] = useState<number>(1450);
  const [compareAtPrice, setCompareAtPrice] = useState<string>("");
  const [imageUrl, setImageUrl] = useState("/images/bags/bag-burgundy-crescent.jpg");
  const [imagePublicId, setImagePublicId] = useState<string | undefined>(undefined);
  const [cutoutUrl, setCutoutUrl] = useState("");
  const [cutoutPublicId, setCutoutPublicId] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState("");
  const [bagStock, setBagStock] = useState<number>(15);
  const [dimensions, setDimensions] = useState("24 × 17 × 8 cm");
  const [strapType, setStrapType] = useState("Shoulder & crossbody straps");
  const [material, setMaterial] = useState("Supple fine-grain eco-leather");
  const [shoeSizes, setShoeSizes] = useState<ShoeSizeStock[]>(DEFAULT_SHOE_SIZES);
  const [shoeSoleType, setShoeSoleType] = useState("Cushioned lightweight sole");
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingCutout, setUploadingCutout] = useState(false);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products
      .filter((p) => (tab === "all" ? true : p.department === tab))
      .filter((p) => {
        if (!q) return true;
        return (
          p.nameAr.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => a.shopOrder - b.shopOrder);
  }, [products, tab, query]);

  const openAddModal = (targetDept: Department) => {
    setEditingProduct(null);
    setDept(targetDept);
    setName("");
    setBrand(targetDept === "bags" ? "Riva Atelier" : "Nike");
    setPrice(targetDept === "bags" ? 1450 : 1750);
    setCompareAtPrice("");
    setImageUrl(
      targetDept === "bags"
        ? "/images/bags/bag-burgundy-crescent.jpg"
        : "/images/shoes/adidas-samba-cream.webp"
    );
    setImagePublicId(undefined);
    setCutoutUrl("");
    setCutoutPublicId(undefined);
    setDescription("");
    setBagStock(15);
    setDimensions("24 × 17 × 8 cm");
    setStrapType("Shoulder & crossbody straps");
    setMaterial("Supple fine-grain eco-leather");
    setShoeSoleType("Cushioned lightweight sole");
    setShoeSizes(DEFAULT_SHOE_SIZES);
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setDept(p.department);
    setName(p.nameEn || p.nameAr);
    setBrand(p.brand);
    setPrice(p.price);
    setCompareAtPrice(p.compareAtPrice ? String(p.compareAtPrice) : "");
    setImageUrl(p.images[0] || "");
    setImagePublicId(p.imagePublicId);
    setCutoutUrl(p.cutoutImage || "");
    setCutoutPublicId(p.cutoutPublicId);
    setDescription(p.descriptionAr);
    if (p.bagSpecs) {
      setBagStock(p.stock);
      setDimensions(p.bagSpecs.dimensions);
      setStrapType(p.bagSpecs.strapType);
      setMaterial(p.bagSpecs.material);
    }
    if (p.shoeSpecs) {
      setShoeSizes(p.shoeSpecs.sizes);
      setShoeSoleType(p.shoeSpecs.soleType);
      setMaterial(p.shoeSpecs.material);
    }
    setModalOpen(true);
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "main" | "cutout"
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (target === "main") setUploadingMain(true);
    else setUploadingCutout(true);

    try {
      const folder =
        target === "cutout" ? "riva-step/cutouts" : "riva-step/products";
      const { url, publicId, via } = await uploadImageToCloudinary(file, folder);
      if (target === "main") {
        setImageUrl(url);
        setImagePublicId(publicId);
      } else {
        setCutoutUrl(url);
        setCutoutPublicId(publicId);
      }

      showToast(
        via === "cloudinary"
          ? "تم رفع الصورة على كلاوديناري بنجاح"
          : "تم تجهيز الصورة محلياً (أضف إعدادات كلاوديناري للرفع السحابي)"
      );
    } catch {
      showToast("تعذر رفع الصورة، حاول مرة أخرى");
    } finally {
      if (target === "main") setUploadingMain(false);
      else setUploadingCutout(false);
      e.target.value = "";
    }
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const totalShoeStock = shoeSizes.reduce((s, x) => s + x.stock, 0);
    const parsedCompare = compareAtPrice ? Number(compareAtPrice) : undefined;
    const validCompare =
      parsedCompare && parsedCompare > Number(price) ? parsedCompare : undefined;

    const payload: Omit<Product, "id" | "createdAt"> = {
      slug:
        editingProduct?.slug ||
        cleanName.toLowerCase().replace(/\s+/g, "-") + "-" + Date.now(),
      sku:
        editingProduct?.sku ||
        `${dept === "bags" ? "RV-BG" : "RV-SH"}-${Math.floor(300 + Math.random() * 600)}`,
      department: dept,
      nameAr: cleanName,
      nameEn: cleanName,
      brand: brand.trim() || "Riva Step",
      price: Number(price) || 0,
      compareAtPrice: validCompare,
      images: [imageUrl.trim() || "/images/bags/bag-burgundy-crescent.jpg"],
      cutoutImage: cutoutUrl.trim() || undefined,
      imagePublicId,
      cutoutPublicId,
      hookAnchorX: editingProduct?.hookAnchorX,
      badge: editingProduct?.badge ?? "",
      descriptionAr:
        description.trim() || "Signature piece curated by Riva Step.",
      highlightsAr: editingProduct?.highlightsAr ?? [
        "Selected premium materials",
        "Full inspection before payment",
      ],
      active: editingProduct ? editingProduct.active : true,
      stock: dept === "bags" ? Number(bagStock) || 0 : totalShoeStock,
      shopOrder:
        editingProduct?.shopOrder ??
        products.filter((x) => x.department === dept).length + 1,
      bagSpecs:
        dept === "bags"
          ? {
              dimensions,
              strapType,
              material,
              capacityNote:
                editingProduct?.bagSpecs?.capacityNote ||
                "Fits phone, wallet, keys & daily essentials",
            }
          : undefined,
      shoeSpecs:
        dept === "shoes"
          ? {
              sizes: shoeSizes,
              soleType: shoeSoleType,
              material,
            }
          : undefined,
    };

    if (editingProduct) {
      updateProduct(editingProduct.id, payload);
    } else {
      addProduct(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border">
        <div>
          <p className="text-[11px] text-gold font-medium">إدارة الكتالوج</p>
          <h1 className="text-xl sm:text-2xl font-bold text-ink mt-0.5">
            المنتجات
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openAddModal("bags")}
            className="h-9 px-4 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة شنطة</span>
          </button>
          <button
            type="button"
            onClick={() => openAddModal("shoes")}
            className="h-9 px-4 rounded-full bg-card border border-border text-ink text-xs font-semibold flex items-center gap-1.5 hover:border-burgundy hover:text-burgundy transition"
          >
            <Plus className="w-3.5 h-3.5 text-burgundy" />
            <span>إضافة شوز</span>
          </button>
        </div>
      </div>

      {/* Department Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-5 border-b border-border sm:border-b-0 pb-2 sm:pb-0 text-xs">
          {[
            {
              key: "bags",
              label: "الشنط",
              count: products.filter((p) => p.department === "bags").length,
              icon: ShoppingBag,
            },
            {
              key: "shoes",
              label: "الشوزات",
              count: products.filter((p) => p.department === "shoes").length,
              icon: Footprints,
            },
            {
              key: "all",
              label: "الكل",
              count: products.length,
              icon: Copy,
            },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key as AdminProductTab)}
                className={`flex items-center gap-1.5 pb-1 transition ${
                  active
                    ? "text-burgundy font-bold border-b-2 border-burgundy"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{t.label}</span>
                <span className="font-num text-[11px] opacity-75">
                  ({t.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="w-4 h-4 text-ink-muted absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث بالاسم أو الماركة..."
            className="w-full h-9 pr-10 pl-3 rounded-xl bg-card border border-border text-xs focus:outline-none focus:border-burgundy"
          />
        </div>
      </div>

      {/* Clean Product Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProducts.map((p) => (
          <div
            key={p.id}
            className={`p-4 rounded-2xl bg-card border transition flex flex-col justify-between gap-3 ${
              p.active
                ? "border-border"
                : "border-border/60 opacity-65 bg-cream/40"
            }`}
          >
            <div className="flex gap-3">
              <img
                src={p.images[0]}
                alt={p.nameEn || p.nameAr}
                className="w-20 h-24 rounded-xl object-cover bg-studio shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-1 text-[11px] text-ink-muted">
                  <span>{p.department === "bags" ? "شنطة" : "شوز"}</span>
                  <span className="font-num">#{p.shopOrder}</span>
                </div>
                <h3 className="text-sm font-bold text-ink truncate">
                  {p.nameEn || p.nameAr}
                </h3>
                <div className="flex items-center gap-2 font-num text-xs">
                  <span dir="ltr" className="font-bold text-burgundy">
                    {formatEGP(p.price)}
                  </span>
                  {p.compareAtPrice && p.compareAtPrice > p.price && (
                    <span
                      dir="ltr"
                      className="text-[11px] line-through text-ink-muted"
                    >
                      {formatEGP(p.compareAtPrice)}
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-ink-muted font-num">
                  المخزون: {p.stock} قطعة
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-border/70">
              <button
                type="button"
                onClick={() => toggleProductActive(p.id)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition ${
                  p.active
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                    : "bg-cream text-ink-muted border-border"
                }`}
              >
                {p.active ? (
                  <>
                    <Eye className="w-3 h-3" /> <span>منشور</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="w-3 h-3" /> <span>مخفي</span>
                  </>
                )}
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openEditModal(p)}
                  className="px-3 py-1 rounded-full border border-border bg-cream/70 text-ink text-xs font-semibold flex items-center gap-1 hover:border-burgundy hover:text-burgundy transition"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>تعديل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPendingDeleteProduct(p)}
                  aria-label="حذف المنتج"
                  className="w-8 h-8 rounded-full border border-border bg-cream/70 text-ink-muted hover:bg-red-600 hover:text-white hover:border-red-600 flex items-center justify-center transition"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Decluttered Add / Edit Product Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-ink/45 backdrop-blur-xs">
          <form
            onSubmit={handleSaveProduct}
            className="bg-cream rounded-2xl border border-border max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h2 className="text-base font-bold text-ink">
                {editingProduct ? "تعديل المنتج" : "إضافة منتج جديد"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Department Toggle */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-card border border-border">
              <button
                type="button"
                onClick={() => setDept("bags")}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  dept === "bags"
                    ? "bg-burgundy text-cream"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>شنطة</span>
              </button>
              <button
                type="button"
                onClick={() => setDept("shoes")}
                className={`py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                  dept === "shoes"
                    ? "bg-burgundy text-cream"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                <span>شوز</span>
              </button>
            </div>

            {/* Essential Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">اسم المنتج *</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-card border border-border focus:outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">الماركة</label>
                <input
                  type="text"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-card border border-border focus:outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">
                  السعر (<span className="font-num">EGP</span>) *
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  dir="ltr"
                  value={price}
                  onChange={(e) => setPrice(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl bg-card border border-border font-num text-left focus:outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="font-semibold block mb-1">
                  السعر قبل الخصم (<span className="font-num">EGP</span>)
                </label>
                <input
                  type="number"
                  min={0}
                  dir="ltr"
                  placeholder="اختياري"
                  value={compareAtPrice}
                  onChange={(e) => setCompareAtPrice(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-card border border-border font-num text-left focus:outline-none focus:border-burgundy"
                />
              </div>
            </div>

            {/* Cloudinary Image Upload */}
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-3 text-xs">
              <label className="font-semibold block">صورة المنتج</label>
              <div className="flex items-center gap-3">
                <img
                  src={imageUrl || "/images/bags/bag-burgundy-crescent.jpg"}
                  alt="معاينة"
                  className="w-16 h-20 rounded-xl object-cover bg-studio border border-border shrink-0"
                />
                <div className="flex-1 space-y-2 min-w-0">
                  <input
                    type="text"
                    dir="ltr"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="رابط الصورة"
                    className="w-full h-9 px-3 rounded-lg bg-cream/60 border border-border text-xs font-num text-left"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-burgundy text-cream font-semibold cursor-pointer hover:bg-burgundy-deep transition">
                      {uploadingMain ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {uploadingMain ? "جاري الرفع..." : "رفع صورة"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingMain}
                        onChange={(e) => void handleUploadImage(e, "main")}
                        className="hidden"
                      />
                    </label>

                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-cream/70 text-ink font-semibold cursor-pointer hover:border-burgundy transition">
                      {uploadingCutout ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="w-3.5 h-3.5 text-burgundy" />
                      )}
                      <span>
                        {uploadingCutout
                          ? "جاري الرفع..."
                          : cutoutUrl
                            ? "تحديث صورة مفرغة"
                            : "صورة مفرغة (اختياري)"}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        disabled={uploadingCutout}
                        onChange={(e) => void handleUploadImage(e, "cutout")}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Department-Specific Specs */}
            {dept === "bags" ? (
              <div className="p-4 rounded-xl bg-card border border-border space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-burgundy">مواصفات الشنطة</h3>
                  <span className="text-[10px] text-ink-muted">
                    (يظهر في المتجر بالإنجليزية)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-semibold block mb-1">المخزون</label>
                    <input
                      type="number"
                      min={0}
                      dir="ltr"
                      value={bagStock}
                      onChange={(e) => setBagStock(Number(e.target.value))}
                      className="w-full h-9 px-3 rounded-lg bg-cream/60 border border-border font-num text-left"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">الأبعاد</label>
                    <input
                      type="text"
                      value={dimensions}
                      onChange={(e) => setDimensions(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-cream/60 border border-border"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">الخامة</label>
                    <input
                      type="text"
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-cream/60 border border-border"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">الأحزمة</label>
                    <input
                      type="text"
                      value={strapType}
                      onChange={(e) => setStrapType(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-cream/60 border border-border"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-xl bg-card border border-border space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-burgundy">مقاسات الشوز والمخزون</h3>
                  <span className="text-[10px] text-ink-muted">
                    (النعل والخامة يظهران بالإنجليزية)
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {shoeSizes.map((s, idx) => (
                    <div
                      key={s.size}
                      className="p-2 rounded-lg bg-cream/60 border border-border text-center"
                    >
                      <span className="font-num font-bold block text-burgundy mb-1">
                        {s.size}
                      </span>
                      <input
                        type="number"
                        min={0}
                        dir="ltr"
                        value={s.stock}
                        onChange={(e) => {
                          const val = Number(e.target.value) || 0;
                          setShoeSizes((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, stock: val } : x
                            )
                          );
                        }}
                        className="w-full h-8 text-center rounded-md bg-card border border-border font-num"
                      />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="font-semibold block mb-1">النعل</label>
                    <input
                      type="text"
                      value={shoeSoleType}
                      onChange={(e) => setShoeSoleType(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-cream/60 border border-border"
                    />
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">الخامة</label>
                    <input
                      type="text"
                      value={material}
                      onChange={(e) => setMaterial(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg bg-cream/60 border border-border"
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="text-xs">
              <label className="font-semibold block mb-1">
                الوصف{" "}
                <span className="text-[10px] font-normal text-ink-muted">
                  (يظهر في المتجر بالإنجليزية)
                </span>
              </label>
              <textarea
                rows={2}
                dir="ltr"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Structured eco-leather silhouette with gold hardware..."
                className="w-full p-3 rounded-xl bg-card border border-border text-left focus:outline-none focus:border-burgundy"
              />
            </div>

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex-1 h-10 rounded-full border border-border bg-card text-xs font-semibold"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 h-10 rounded-full bg-burgundy text-cream text-xs font-bold hover:bg-burgundy-deep transition"
              >
                {editingProduct ? "حفظ التعديلات" : "إضافة للمتجر"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteProduct)}
        title="تأكيد حذف المنتج"
        description={`هل أنت متأكد من حذف "${pendingDeleteProduct?.nameEn ?? ""}" نهائياً من المتجر ومن كلاوديناري؟`}
        confirmLabel="حذف المنتج"
        onCancel={() => setPendingDeleteProduct(null)}
        onConfirm={() => {
          if (pendingDeleteProduct) deleteProduct(pendingDeleteProduct.id);
          setPendingDeleteProduct(null);
        }}
      />
    </div>
  );
}
