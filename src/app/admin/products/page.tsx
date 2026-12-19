"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  ChevronLeft,
  ChevronRight,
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
  X,
} from "lucide-react";
import { useRivaStore } from "@/context/RivaStoreContext";
import { formatEGP } from "@/data/seed";
import { uploadImageToCloudinary } from "@/lib/cloudinary";
import {
  finalizeCutoutCanvas,
  prepareCutoutForEditing,
  type PreparedCutout,
} from "@/lib/cutoutProcessor";
import { createUniqueProductSlug } from "@/lib/slug";
import { CutoutEditorModal } from "@/components/admin/CutoutEditorModal";
import { AdminSelect } from "@/components/admin/AdminSelect";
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
    toggleProductActive,
    showToast,
  } = useRivaStore();

  const [tab, setTab] = useState<AdminProductTab>("all");
  const [query, setQuery] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [viewProduct, setViewProduct] = useState<Product | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [dept, setDept] = useState<Department>("bags");
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("Riva Atelier");
  const [price, setPrice] = useState<number>(1450);
  const [compareAtPrice, setCompareAtPrice] = useState<string>("");
  const [productImages, setProductImages] = useState<string[]>([]);
  const [imagePublicId, setImagePublicId] = useState<string | undefined>(undefined);
  const [cutoutUrl, setCutoutUrl] = useState("");
  const [cutoutPublicId, setCutoutPublicId] = useState<string | undefined>(undefined);
  const [hookAnchorX, setHookAnchorX] = useState<number | undefined>(undefined);
  const [description, setDescription] = useState("");
  const [bagStock, setBagStock] = useState<number>(15);
  const [dimensions, setDimensions] = useState("24 × 17 × 8 cm");
  const [strapType, setStrapType] = useState("Shoulder & crossbody straps");
  const [material, setMaterial] = useState("Supple fine-grain eco-leather");
  const [shoeSizes, setShoeSizes] = useState<ShoeSizeStock[]>(DEFAULT_SHOE_SIZES);
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingCutout, setUploadingCutout] = useState(false);
  const [cutoutStatus, setCutoutStatus] = useState("");
  const [cutoutEditor, setCutoutEditor] = useState<PreparedCutout | null>(null);
  const [draggedImgIdx, setDraggedImgIdx] = useState<number | null>(null);
  const [dragOverImgIdx, setDragOverImgIdx] = useState<number | null>(null);
  const [customBrands, setCustomBrands] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem("rivastep_custom_brands");
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter(
          (x): x is string => typeof x === "string" && !!x.trim()
        );
      }
    } catch {
      // ignore malformed storage
    }
    return [];
  });
  const [newBrandOpen, setNewBrandOpen] = useState(false);
  const [newBrandInput, setNewBrandInput] = useState("");
  const [newBrandError, setNewBrandError] = useState("");

  const brandOptions = useMemo(() => {
    const isRivaBrand = (b: string) => /^riva(\b|\s|-|$)/i.test(b.trim());
    const set = new Set<string>(
      dept === "shoes"
        ? ["Nike", "Adidas", "New Balance", "Balenciaga", "Puma", "Dior"]
        : ["Riva Atelier", "Nike", "Adidas", "New Balance", "Balenciaga", "Puma", "Dior"]
    );
    products.forEach((p) => {
      const b = p.brand?.trim();
      if (b && !(dept === "shoes" && isRivaBrand(b))) set.add(b);
    });
    customBrands.forEach((b) => {
      const trimmed = b.trim();
      if (trimmed && !(dept === "shoes" && isRivaBrand(trimmed))) {
        set.add(trimmed);
      }
    });
    const current = brand.trim();
    if (current && !(dept === "shoes" && isRivaBrand(current))) {
      set.add(current);
    }
    return Array.from(set).map((b) => ({ value: b, label: b }));
  }, [products, customBrands, brand, dept]);

  const handleSaveNewBrand = () => {
    const name = newBrandInput.trim();
    if (!name) {
      setNewBrandError("اكتب اسم الماركة أولاً");
      return;
    }
    if (name === "__add_new__") {
      setNewBrandError("اكتب اسم ماركة صحيح");
      return;
    }
    setCustomBrands((prev) => {
      if (prev.includes(name)) return prev;
      const next = [...prev, name];
      try {
        window.localStorage.setItem(
          "rivastep_custom_brands",
          JSON.stringify(next)
        );
      } catch {
        // storage unavailable; keep in-memory
      }
      return next;
    });
    setBrand(name);
    setNewBrandInput("");
    setNewBrandError("");
    setNewBrandOpen(false);
    showToast(`تمت إضافة الماركة: ${name}`);
  };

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
    setProductImages([]);
    setImagePublicId(undefined);
    setCutoutUrl("");
    setCutoutPublicId(undefined);
    setHookAnchorX(undefined);
    setDescription("");
    setBagStock(15);
    setDimensions("24 × 17 × 8 cm");
    setStrapType("Shoulder & crossbody straps");
    setMaterial("Supple fine-grain eco-leather");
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
    setProductImages((p.images || []).filter(Boolean));
    setImagePublicId(p.imagePublicId);
    setCutoutUrl(p.cutoutImage || "");
    setCutoutPublicId(p.cutoutPublicId);
    setHookAnchorX(p.hookAnchorX);
    setDescription(p.descriptionAr);
    if (p.bagSpecs) {
      setBagStock(p.stock);
      setDimensions(p.bagSpecs.dimensions);
      setStrapType(p.bagSpecs.strapType);
      setMaterial(p.bagSpecs.material);
    }
    if (p.shoeSpecs) {
      setShoeSizes(p.shoeSpecs.sizes);
    }
    setModalOpen(true);
  };

  const handleUploadImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "main" | "cutout"
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    if (target === "main") setUploadingMain(true);
    else setUploadingCutout(true);

    try {
      const folder =
        target === "cutout" ? "riva-step/cutouts" : "riva-step/products";
      if (target === "main") {
        const uploadedUrls: string[] = [];
        let firstPublicId: string | undefined;
        let usedCloudinary = false;
        for (const file of files) {
          const { url, publicId, via } = await uploadImageToCloudinary(
            file,
            folder
          );
          if (url) uploadedUrls.push(url);
          if (!firstPublicId && publicId) firstPublicId = publicId;
          if (via === "cloudinary") usedCloudinary = true;
        }
        if (uploadedUrls.length > 0) {
          setProductImages((prev) => [...prev, ...uploadedUrls]);
          if (firstPublicId) {
            setImagePublicId((prev) => prev || firstPublicId);
          }
        }
        showToast(
          usedCloudinary
            ? uploadedUrls.length > 1
              ? `تم رفع ${uploadedUrls.length} صور بنجاح`
              : "تم رفع الصورة على كلاوديناري بنجاح"
            : "تم تجهيز الصورة محلياً (أضف إعدادات كلاوديناري للرفع السحابي)"
        );
      } else {
        const prepared = await prepareCutoutForEditing(files[0], (status) =>
          setCutoutStatus(status)
        );
        setCutoutEditor(prepared);
      }
    } catch {
      showToast("تعذر معالجة أو رفع الصورة، حاول مرة أخرى");
    } finally {
      if (target === "main") setUploadingMain(false);
      else {
        setUploadingCutout(false);
        setCutoutStatus("");
      }
      e.target.value = "";
    }
  };

  const handleConfirmCutout = async (editedCanvas: HTMLCanvasElement) => {
    const autoRemoved = cutoutEditor?.autoRemovedBackground ?? false;
    setUploadingCutout(true);
    setCutoutStatus("جاري ضبط الأبعاد والرفع...");
    try {
      const finalized = await finalizeCutoutCanvas(editedCanvas, dept);
      const { url, publicId, via } = await uploadImageToCloudinary(
        finalized.file,
        "riva-step/cutouts"
      );
      setCutoutUrl(url);
      setCutoutPublicId(publicId);
      if (dept === "bags" && finalized.hookAnchorX !== undefined) {
        setHookAnchorX(finalized.hookAnchorX);
      }
      setCutoutEditor(null);
      showToast(
        via === "cloudinary"
          ? autoRemoved
            ? "تم تفريغ الخلفية وضبط الصورة للهيرو بنجاح"
            : "تم ضبط ورفع الصورة المفرغة بنجاح"
          : "تم تفريغ وتجهيز الصورة محلياً (أضف إعدادات كلاوديناري للرفع السحابي)"
      );
    } catch {
      showToast("تعذر رفع الصورة المفرغة، حاول مرة أخرى");
    } finally {
      setUploadingCutout(false);
      setCutoutStatus("");
    }
  };

  const removeProductImage = (idx: number) => {
    setProductImages((prev) => prev.filter((_, i) => i !== idx));
    showToast("تم حذف الصورة");
  };

  const moveProductImage = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= productImages.length ||
      toIdx >= productImages.length
    ) {
      return;
    }
    setProductImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const setAsMainImage = (idx: number) => {
    if (idx <= 0) return;
    moveProductImage(idx, 0);
    showToast("تم تعيين الصورة كرئيسية");
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    if (productImages.length === 0) {
      showToast("يرجى رفع صورة واحدة على الأقل للمنتج");
      return;
    }

    const totalShoeStock = shoeSizes.reduce((s, x) => s + x.stock, 0);
    const parsedCompare = compareAtPrice ? Number(compareAtPrice) : undefined;
    const validCompare =
      parsedCompare && parsedCompare > Number(price) ? parsedCompare : undefined;

    const otherSlugs = products
      .filter((p) => p.id !== editingProduct?.id)
      .map((p) => p.slug);
    const nextSlug = createUniqueProductSlug(cleanName, otherSlugs);

    const payload: Omit<Product, "id" | "createdAt"> = {
      slug: nextSlug,
      sku:
        editingProduct?.sku ||
        `${dept === "bags" ? "RV-BG" : "RV-SH"}-${Math.floor(300 + Math.random() * 600)}`,
      department: dept,
      nameAr: cleanName,
      nameEn: cleanName,
      brand: dept === "bags" ? "Riva Atelier" : brand.trim() || "Nike",
      price: Number(price) || 0,
      compareAtPrice: validCompare,
      images: productImages,
      cutoutImage: cutoutUrl.trim() || undefined,
      imagePublicId,
      cutoutPublicId,
      hookAnchorX: dept === "bags" ? hookAnchorX : undefined,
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
              soleType: editingProduct?.shoeSpecs?.soleType ?? "",
              material: editingProduct?.shoeSpecs?.material ?? "",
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
          {tab !== "shoes" && (
            <button
              type="button"
              onClick={() => openAddModal("bags")}
              className="h-9 px-4 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep transition"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة شنطة</span>
            </button>
          )}
          {tab !== "bags" && (
            <button
              type="button"
              onClick={() => openAddModal("shoes")}
              className={`h-9 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 transition ${
                tab === "shoes"
                  ? "bg-burgundy text-cream hover:bg-burgundy-deep"
                  : "bg-card border border-border text-ink hover:border-burgundy hover:text-burgundy"
              }`}
            >
              <Plus
                className={`w-3.5 h-3.5 ${
                  tab === "shoes" ? "" : "text-burgundy"
                }`}
              />
              <span>إضافة شوز</span>
            </button>
          )}
        </div>
      </div>

      {/* Department Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-5 border-b border-border sm:border-b-0 pb-2 sm:pb-0 text-xs">
          {[
            {
              key: "all",
              label: "الكل",
              count: products.length,
              icon: Copy,
            },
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
            role="button"
            tabIndex={0}
            onClick={() => setViewProduct(p)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setViewProduct(p);
              }
            }}
            title="عرض بيانات المنتج"
            className={`p-4 rounded-2xl bg-card border transition flex flex-col justify-between gap-3 cursor-pointer hover:border-burgundy/50 ${
              p.active
                ? "border-border"
                : "border-border/60 opacity-65 bg-cream/40"
            }`}
          >
            <div className="flex gap-3">
              <Image
                src={p.images[0]}
                alt={p.nameEn || p.nameAr}
                width={80}
                height={96}
                unoptimized={
                  !p.images[0].startsWith("/") &&
                  !p.images[0].includes("res.cloudinary.com")
                }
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
                {p.department === "shoes" && p.shoeSpecs?.sizes?.length ? (
                  <div className="flex flex-wrap items-center gap-1 pt-0.5">
                    {p.shoeSpecs.sizes.map((s) => (
                      <span
                        key={s.size}
                        dir="ltr"
                        title={`مقاس ${s.size}: ${s.stock} قطعة`}
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md border text-[10px] font-num ${
                          s.stock > 0
                            ? "bg-cream/70 border-border text-ink"
                            : "bg-cream/40 border-border/60 text-ink-muted/60"
                        }`}
                      >
                        <span className="font-semibold">{s.size}</span>
                        <span className="opacity-60">·</span>
                        <span>{s.stock}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-ink-muted font-num">
                    المخزون: {p.stock} قطعة
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2.5 border-t border-border/70">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleProductActive(p.id);
                }}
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
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(p);
                  }}
                  className="px-3 py-1 rounded-full border border-border bg-cream/70 text-ink text-xs font-semibold flex items-center gap-1 hover:border-burgundy hover:text-burgundy transition"
                >
                  <Edit3 className="w-3 h-3" />
                  <span>تعديل</span>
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
            className="bg-cream rounded-2xl border border-border max-w-xl w-full p-5 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto no-scrollbar"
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
              {dept !== "bags" && (
                <div>
                  <label className="font-semibold block mb-1">الماركة</label>
                  <AdminSelect
                    ariaLabel="الماركة"
                    value={brand}
                    onChange={(val) => {
                      if (val === "__add_new__") {
                        setNewBrandInput("");
                        setNewBrandError("");
                        setNewBrandOpen(true);
                        return;
                      }
                      setBrand(val);
                    }}
                    options={[
                      { value: "__add_new__", label: "＋ إضافة ماركة جديدة" },
                      ...brandOptions,
                    ]}
                    placeholder="اختر الماركة"
                  />
                </div>
              )}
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

            {/* Cloudinary Multi-Image Upload */}
            <div className="p-3.5 rounded-xl bg-card border border-border space-y-4 text-xs">
              {/* Regular Product Gallery Images */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="font-semibold block text-ink">
                      صور المنتج
                    </label>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-burgundy text-cream font-semibold cursor-pointer hover:bg-burgundy-deep transition shrink-0">
                    {uploadingMain ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="w-3.5 h-3.5" />
                    )}
                    <span>{uploadingMain ? "جاري الرفع..." : "رفع صورة"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingMain}
                      onChange={(e) => void handleUploadImage(e, "main")}
                      className="hidden"
                    />
                  </label>
                </div>

                {productImages.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-border bg-cream/40 text-center text-[11px] text-ink-muted">
                    لم يتم رفع صور للمنتج بعد. اضغط «رفع صورة» لإضافة صورة أو أكثر.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {productImages.length > 1 && (
                      <p className="text-[10px] text-ink-muted">
                        اسحب الصور لإعادة ترتيبها أو استخدم الأسهم (الصورة الأولى هي الرئيسية)
                      </p>
                    )}
                    <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                      {productImages.map((imgSrc, idx) => (
                        <div
                          key={`${imgSrc}-${idx}`}
                          draggable={productImages.length > 1}
                          onDragStart={() => setDraggedImgIdx(idx)}
                          onDragOver={(e) => {
                            if (draggedImgIdx === null || draggedImgIdx === idx) return;
                            e.preventDefault();
                            if (dragOverImgIdx !== idx) setDragOverImgIdx(idx);
                          }}
                          onDragLeave={() => {
                            if (dragOverImgIdx === idx) setDragOverImgIdx(null);
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            if (draggedImgIdx !== null && draggedImgIdx !== idx) {
                              moveProductImage(draggedImgIdx, idx);
                            }
                            setDraggedImgIdx(null);
                            setDragOverImgIdx(null);
                          }}
                          onDragEnd={() => {
                            setDraggedImgIdx(null);
                            setDragOverImgIdx(null);
                          }}
                          className={`relative aspect-[4/5] rounded-xl overflow-hidden bg-studio border-2 group transition ${
                            productImages.length > 1 ? "cursor-grab active:cursor-grabbing" : ""
                          } ${
                            idx === 0 ? "border-burgundy" : "border-border"
                          } ${
                            draggedImgIdx === idx ? "opacity-50" : ""
                          } ${
                            dragOverImgIdx === idx ? "ring-2 ring-burgundy ring-offset-1" : ""
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setAsMainImage(idx)}
                            title={idx === 0 ? "الصورة الرئيسية" : "اجعلها الصورة الرئيسية"}
                            className="relative block w-full h-full"
                          >
                            <Image
                              src={imgSrc}
                              alt={`صورة ${idx + 1}`}
                              fill
                              sizes="80px"
                              draggable={false}
                              unoptimized={
                                !imgSrc.startsWith("/") &&
                                !imgSrc.includes("res.cloudinary.com")
                              }
                              className="object-cover pointer-events-none"
                            />
                          </button>

                          {idx === 0 && (
                            <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-burgundy text-cream text-[9px] font-semibold pointer-events-none">
                              الرئيسية
                            </span>
                          )}

                          <button
                            type="button"
                            onClick={() => removeProductImage(idx)}
                            aria-label="حذف الصورة"
                            className="absolute top-1 left-1 w-5 h-5 rounded-full bg-ink/80 text-cream hover:bg-red-600 flex items-center justify-center transition"
                          >
                            <X className="w-3 h-3" />
                          </button>

                          {productImages.length > 1 && (
                            <div className="absolute inset-x-1 bottom-1 flex items-center justify-between gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveProductImage(idx, idx - 1);
                                }}
                                aria-label="تحريك لليمين"
                                title="تحريك قبل"
                                className="w-5 h-5 rounded-full bg-cream/92 border border-border/80 text-ink hover:bg-burgundy hover:text-cream disabled:opacity-30 flex items-center justify-center transition"
                              >
                                <ChevronRight className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === productImages.length - 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  moveProductImage(idx, idx + 1);
                                }}
                                aria-label="تحريك لليسار"
                                title="تحريك بعد"
                                className="w-5 h-5 rounded-full bg-cream/92 border border-border/80 text-ink hover:bg-burgundy hover:text-cream disabled:opacity-30 flex items-center justify-center transition"
                              >
                                <ChevronLeft className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Dedicated Hero Cutout Image */}
              <div className="pt-3 border-t border-border/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  {cutoutUrl ? (
                    <div className="relative w-12 h-14 rounded-lg border border-border bg-[radial-gradient(circle_at_50%_50%,#ffffff,#efe8e0)] overflow-hidden shrink-0">
                      <Image
                        src={cutoutUrl}
                        alt="معاينة الصورة المفرغة"
                        fill
                        sizes="48px"
                        unoptimized={
                          !cutoutUrl.startsWith("/") &&
                          !cutoutUrl.includes("res.cloudinary.com")
                        }
                        className="object-contain p-1"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setCutoutUrl("");
                          setCutoutPublicId(undefined);
                          setHookAnchorX(undefined);
                          showToast("تم إزالة الصورة المفرغة");
                        }}
                        aria-label="إزالة الصورة المفرغة"
                        className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-ink/80 text-cream hover:bg-red-600 flex items-center justify-center transition"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  ) : null}
                  <div className="min-w-0">
                    <span className="font-semibold text-ink block">
                      صورة مفرغة (للهيرو)
                    </span>
                  </div>
                </div>

                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border bg-cream/70 text-ink font-semibold cursor-pointer hover:border-burgundy transition shrink-0">
                  {uploadingCutout ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5 text-burgundy" />
                  )}
                  <span>
                    {uploadingCutout
                      ? cutoutStatus || "جاري التجهيز..."
                      : cutoutUrl
                        ? "تغيير الصورة المفرغة"
                        : "رفع صورة مفرغة"}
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

            {/* Department-Specific Specs */}
            {dept === "bags" ? (
              <div className="p-4 rounded-xl bg-card border border-border space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-burgundy">مواصفات الشنطة</h3>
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
                <h3 className="font-bold text-burgundy">مقاسات الشوز والمخزون</h3>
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
              </div>
            )}

            <div className="text-xs">
              <label className="font-semibold block mb-1">الوصف</label>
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

      {viewProduct && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-3 sm:p-6 bg-ink/45 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewProduct(null);
          }}
        >
          <div
            dir="rtl"
            className="bg-cream rounded-2xl border border-border max-w-xl w-full shadow-2xl max-h-[90vh] overflow-y-auto no-scrollbar"
          >
            <div className="flex items-center justify-between gap-3 p-3.5 sm:px-4 border-b border-border">
              <div className="min-w-0">
                <p className="text-[10px] tracking-[0.22em] uppercase text-gold font-semibold">
                  بيانات المنتج
                </p>
                <h2 className="text-base sm:text-lg font-bold text-ink truncate mt-0.5">
                  {viewProduct.nameEn || viewProduct.nameAr}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewProduct(null)}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center text-ink-muted hover:text-burgundy shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 sm:p-4 space-y-3">
              <div className="flex gap-3">
                <div className="relative w-24 h-28 rounded-xl overflow-hidden bg-studio border border-border shrink-0">
                  {viewProduct.images?.[0] ? (
                    <Image
                      src={viewProduct.images[0]}
                      alt={viewProduct.nameEn || viewProduct.nameAr}
                      fill
                      sizes="96px"
                      unoptimized={
                        !viewProduct.images[0].startsWith("/") &&
                        !viewProduct.images[0].includes("res.cloudinary.com")
                      }
                      className="object-cover"
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="px-2 py-0.5 rounded-full bg-blush/70 text-burgundy font-semibold">
                      {viewProduct.department === "bags" ? "شنطة" : "شوز"}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full font-semibold ${
                        viewProduct.active
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-cream text-ink-muted border border-border"
                      }`}
                    >
                      {viewProduct.active ? "منشور" : "مخفي"}
                    </span>
                    {viewProduct.badge && (
                      <span className="px-2 py-0.5 rounded-full bg-card border border-border text-ink-muted">
                        {viewProduct.badge}
                      </span>
                    )}
                  </div>
                  {viewProduct.nameAr && viewProduct.nameAr !== viewProduct.nameEn && (
                    <p className="text-xs text-ink-muted">{viewProduct.nameAr}</p>
                  )}
                  <div className="flex items-center gap-2 font-num text-sm">
                    <span dir="ltr" className="font-bold text-burgundy">
                      {formatEGP(viewProduct.price)}
                    </span>
                    {viewProduct.compareAtPrice &&
                      viewProduct.compareAtPrice > viewProduct.price && (
                        <span
                          dir="ltr"
                          className="text-[11px] line-through text-ink-muted"
                        >
                          {formatEGP(viewProduct.compareAtPrice)}
                        </span>
                      )}
                  </div>
                  <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-ink-muted pt-1">
                    <span>
                      الماركة:{" "}
                      <strong className="text-ink">{viewProduct.brand || "—"}</strong>
                    </span>
                    <span>
                      الترتيب:{" "}
                      <strong className="text-ink font-num">
                        #{viewProduct.shopOrder}
                      </strong>
                    </span>
                    <span>
                      SKU:{" "}
                      <strong className="text-ink font-num" dir="ltr">
                        {viewProduct.sku || "—"}
                      </strong>
                    </span>
                    <span>
                      القسم:{" "}
                      <strong className="text-ink">
                        {viewProduct.department === "bags" ? "شنط" : "شوزات"}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {viewProduct.images && viewProduct.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar">
                  {viewProduct.images.map((img, idx) => (
                    <div
                      key={`${img}-${idx}`}
                      className="relative w-12 h-14 rounded-lg overflow-hidden border border-border bg-studio shrink-0"
                    >
                      <Image
                        src={img}
                        alt=""
                        fill
                        sizes="48px"
                        unoptimized={
                          !img.startsWith("/") &&
                          !img.includes("res.cloudinary.com")
                        }
                        className="object-cover"
                      />
                    </div>
                  ))}
                </div>
              )}

              <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 text-xs">
                <h3 className="font-bold text-burgundy">المخزون</h3>
                {viewProduct.department === "shoes" &&
                viewProduct.shoeSpecs?.sizes?.length ? (
                  <>
                    <p className="text-ink-muted font-num">
                      الإجمالي: {viewProduct.stock} قطعة
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {viewProduct.shoeSpecs.sizes.map((s) => (
                        <span
                          key={s.size}
                          dir="ltr"
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-num ${
                            s.stock > 0
                              ? "bg-cream/70 border-border text-ink"
                              : "bg-cream/40 border-border/60 text-ink-muted/60"
                          }`}
                        >
                          <span className="font-semibold">{s.size}</span>
                          <span className="opacity-60">·</span>
                          <span>{s.stock}</span>
                        </span>
                      ))}
                    </div>
                  </>
                ) : (
                  <p className="text-ink font-num font-semibold">
                    {viewProduct.stock} قطعة
                  </p>
                )}
              </div>

              {viewProduct.department === "bags" && viewProduct.bagSpecs && (
                <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 text-xs">
                  <h3 className="font-bold text-burgundy">مواصفات الشنطة</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-ink-muted">
                    <span>
                      الأبعاد:{" "}
                      <strong className="text-ink">
                        {viewProduct.bagSpecs.dimensions || "—"}
                      </strong>
                    </span>
                    <span>
                      الحزام:{" "}
                      <strong className="text-ink">
                        {viewProduct.bagSpecs.strapType || "—"}
                      </strong>
                    </span>
                    <span>
                      الخامة:{" "}
                      <strong className="text-ink">
                        {viewProduct.bagSpecs.material || "—"}
                      </strong>
                    </span>
                    <span>
                      السعة:{" "}
                      <strong className="text-ink">
                        {viewProduct.bagSpecs.capacityNote || "—"}
                      </strong>
                    </span>
                  </div>
                </div>
              )}

              {(viewProduct.descriptionAr ||
                (viewProduct.highlightsAr?.length ?? 0) > 0) && (
                <div className="p-3 rounded-xl bg-card border border-border space-y-1.5 text-xs">
                  <h3 className="font-bold text-burgundy">الوصف</h3>
                  {viewProduct.descriptionAr && (
                    <p className="text-[11px] text-ink-muted leading-relaxed">
                      {viewProduct.descriptionAr}
                    </p>
                  )}
                  {(viewProduct.highlightsAr?.length ?? 0) > 0 && (
                    <ul className="space-y-1 text-[11px] text-ink-muted list-disc pr-4">
                      {viewProduct.highlightsAr.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 p-3 sm:px-5 border-t border-border">
              <button
                type="button"
                onClick={() => setViewProduct(null)}
                className="h-9 px-4 rounded-full border border-border bg-card text-ink-muted text-xs font-semibold hover:text-ink transition"
              >
                إغلاق
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = viewProduct;
                  setViewProduct(null);
                  openEditModal(target);
                }}
                className="h-9 px-5 rounded-full bg-burgundy text-cream text-xs font-semibold flex items-center gap-1.5 hover:bg-burgundy-deep transition"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>تعديل المنتج</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <CutoutEditorModal
        open={Boolean(cutoutEditor)}
        department={dept}
        originalCanvas={cutoutEditor?.originalCanvas ?? null}
        cutoutCanvas={cutoutEditor?.cutoutCanvas ?? null}
        saving={uploadingCutout}
        statusText={cutoutStatus}
        onCancel={() => {
          if (!uploadingCutout) setCutoutEditor(null);
        }}
        onConfirm={(editedCanvas) => void handleConfirmCutout(editedCanvas)}
      />

      {newBrandOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6 bg-ink/50 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setNewBrandOpen(false);
              setNewBrandError("");
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveNewBrand();
            }}
            className="w-full max-w-sm rounded-2xl bg-card border border-border p-5 space-y-4 shadow-[0_24px_60px_rgba(34,17,21,0.25)]"
            dir="rtl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-ink">
                إضافة ماركة جديدة
              </h3>
              <button
                type="button"
                onClick={() => {
                  setNewBrandOpen(false);
                  setNewBrandError("");
                }}
                aria-label="إغلاق"
                className="w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-burgundy hover:bg-burgundy/5 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="text-xs space-y-1.5">
              <label className="font-semibold block text-ink">
                اسم الماركة
              </label>
              <input
                type="text"
                autoFocus
                value={newBrandInput}
                onChange={(e) => {
                  setNewBrandInput(e.target.value);
                  if (newBrandError) setNewBrandError("");
                }}
                placeholder="مثال: Balenciaga"
                className="w-full h-10 px-3 rounded-xl bg-cream border border-border focus:outline-none focus:border-burgundy"
              />
              {newBrandError && (
                <p className="text-[11px] text-red-700">{newBrandError}</p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setNewBrandOpen(false);
                  setNewBrandError("");
                }}
                className="flex-1 h-10 rounded-full border border-border text-xs font-semibold text-ink-muted hover:text-ink transition"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="flex-1 h-10 rounded-full bg-burgundy text-cream text-xs font-bold hover:bg-burgundy-deep transition"
              >
                إضافة واختيار
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
