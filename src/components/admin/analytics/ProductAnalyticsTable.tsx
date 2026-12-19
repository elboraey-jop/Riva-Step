"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Package,
  Search,
} from "lucide-react";
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { formatEGP } from "@/data/seed";
import type { Department } from "@/types/store";

export interface ProductPerfRow {
  id: string;
  nameAr: string;
  nameEn: string;
  image: string;
  department: Department;
  brand: string;
  sku: string;
  price: number;
  stock: number;
  active: boolean;
  units: number;
  revenue: number;
  ordersCount: number;
  share: number;
}

const tableFeaturesConfig = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
  },
});

const columnHelper = createColumnHelper<
  typeof tableFeaturesConfig,
  ProductPerfRow
>();

const columns = columnHelper.columns([
  columnHelper.accessor(
    (row) => row.nameEn || row.nameAr || row.sku,
    {
      id: "product",
      header: "المنتج",
      sortFn: "alphanumeric",
      cell: (info) => {
        const row = info.row.original;
        const displayName = row.nameEn || row.nameAr || row.sku;
        return (
          <div className="flex items-center gap-2.5 min-w-0">
            {row.image ? (
              <Image
                src={row.image}
                alt={displayName}
                width={40}
                height={46}
                unoptimized={
                  !row.image.startsWith("/") &&
                  !row.image.includes("res.cloudinary.com")
                }
                className="w-10 h-[46px] rounded-lg object-cover bg-studio border border-border shrink-0"
              />
            ) : (
              <span className="w-10 h-[46px] rounded-lg bg-cream border border-border flex items-center justify-center shrink-0">
                <Package className="w-4 h-4 text-ink-muted" />
              </span>
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink truncate max-w-[190px]">
                {displayName}
              </p>
              <p className="text-[10px] text-ink-muted font-num truncate max-w-[190px]">
                {[row.brand, row.sku].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
        );
      },
    }
  ),
  columnHelper.accessor("department", {
    header: "القسم",
    cell: (info) => {
      const dept = info.getValue();
      const isBags = dept === "bags";
      return (
        <span
          className={`inline-flex items-center justify-center min-w-[54px] px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
            isBags
              ? "bg-burgundy/10 text-burgundy border-burgundy/20"
              : "bg-gold/15 text-ink border-gold/30"
          }`}
        >
          {isBags ? "شنطة" : "شوز"}
        </span>
      );
    },
  }),
  columnHelper.accessor("price", {
    header: "السعر",
    sortDescFirst: true,
    cell: (info) => (
      <span dir="ltr" className="font-num text-[11px] font-semibold text-ink whitespace-nowrap">
        {formatEGP(info.getValue())}
      </span>
    ),
  }),
  columnHelper.accessor("stock", {
    header: "المخزون",
    sortDescFirst: true,
    cell: (info) => {
      const stock = info.getValue();
      const tone =
        stock <= 0
          ? "text-red-700 bg-red-50 border-red-200"
          : stock <= 10
            ? "text-amber-800 bg-amber-50 border-amber-200"
            : "text-emerald-800 bg-emerald-50 border-emerald-200";
      return (
        <span
          dir="ltr"
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-num font-bold whitespace-nowrap ${tone}`}
        >
          {stock <= 0 ? "نفد" : `${stock}`}
          {stock > 0 && <span className="font-arabic font-medium">قطعة</span>}
        </span>
      );
    },
  }),
  columnHelper.accessor("units", {
    header: "المباع",
    sortDescFirst: true,
    cell: (info) => (
      <span dir="ltr" className="font-num text-xs font-bold text-ink">
        {info.getValue()}
      </span>
    ),
  }),
  columnHelper.accessor("revenue", {
    header: "الإيراد",
    sortDescFirst: true,
    cell: (info) => (
      <span dir="ltr" className="font-num text-xs font-bold text-burgundy whitespace-nowrap">
        {formatEGP(info.getValue())}
      </span>
    ),
  }),
  columnHelper.accessor("share", {
    header: "الحصة",
    sortDescFirst: true,
    cell: (info) => {
      const value = info.getValue();
      return (
        <div className="flex items-center gap-2 min-w-[92px]">
          <div className="flex-1 h-1.5 rounded-full bg-cream-deep overflow-hidden">
            <div
              className="h-full rounded-full bg-burgundy"
              style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
            />
          </div>
          <span dir="ltr" className="font-num text-[10px] font-semibold text-ink-muted w-9 text-left">
            {value.toFixed(1)}%
          </span>
        </div>
      );
    },
  }),
  columnHelper.accessor("active", {
    header: "الحالة",
    cell: (info) => {
      const active = info.getValue();
      return (
        <span
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
            active
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-stone-100 text-stone-600 border-stone-200"
          }`}
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              active ? "bg-emerald-500" : "bg-stone-400"
            }`}
          />
          {active ? "منشور" : "مخفي"}
        </span>
      );
    },
  }),
]);

type DeptFilter = "all" | Department;

export function ProductAnalyticsTable({ rows }: { rows: ProductPerfRow[] }) {
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState<DeptFilter>("all");
  const [sorting, setSorting] = useState<SortingState>([
    { id: "revenue", desc: true },
  ]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 6,
  });

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (deptFilter !== "all" && r.department !== deptFilter) return false;
      if (!q) return true;
      return (
        r.nameAr.toLowerCase().includes(q) ||
        r.nameEn.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.brand.toLowerCase().includes(q)
      );
    });
  }, [rows, search, deptFilter]);

  const filteredSummary = useMemo(
    () => ({
      units: filteredRows.reduce((s, r) => s + r.units, 0),
      revenue: filteredRows.reduce((s, r) => s + r.revenue, 0),
    }),
    [filteredRows]
  );

  const pageSize = pagination.pageSize;
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const currentPage = Math.min(pagination.pageIndex, pageCount - 1);
  const tablePagination = useMemo(
    () => ({ pageIndex: currentPage, pageSize }),
    [currentPage, pageSize]
  );

  const resetToFirstPage = () =>
    setPagination((prev) =>
      prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }
    );

  const handleSearchChange = (value: string) => {
    setSearch(value);
    resetToFirstPage();
  };

  const handleDeptChange = (next: DeptFilter) => {
    setDeptFilter(next);
    resetToFirstPage();
  };

  const table = useTable({
    features: tableFeaturesConfig,
    data: filteredRows,
    columns,
    state: { sorting, pagination: tablePagination },
    onSortingChange: (updater) => {
      setSorting(updater);
      resetToFirstPage();
    },
    onPaginationChange: (updater) => {
      setPagination((prev) => {
        const next =
          typeof updater === "function" ? updater(prev) : updater;
        return {
          ...next,
          pageIndex: Math.min(next.pageIndex, pageCount - 1),
        };
      });
    },
  });

  const pageRows = table.getRowModel().rows;
  const totalRows = filteredRows.length;
  const from = totalRows === 0 ? 0 : currentPage * pagination.pageSize + 1;
  const to = Math.min(totalRows, (currentPage + 1) * pagination.pageSize);

  const deptOptions: { key: DeptFilter; label: string }[] = [
    { key: "all", label: "الكل" },
    { key: "bags", label: "شنط" },
    { key: "shoes", label: "شوز" },
  ];

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-card border border-border space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-ink">أداء المنتجات بالتفصيل</h2>
          <p className="text-[11px] text-ink-muted mt-0.5">
            اضغط على عنوان أي عمود للترتيب · البحث والفلترة فورية
          </p>
        </div>
        <div className="flex items-center gap-2 text-[11px] text-ink-muted">
          <span className="px-2.5 py-1 rounded-full bg-cream/70 border border-border">
            المباع:{" "}
            <span dir="ltr" className="font-num font-bold text-ink">
              {filteredSummary.units}
            </span>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-cream/70 border border-border">
            الإيراد:{" "}
            <span dir="ltr" className="font-num font-bold text-burgundy">
              {formatEGP(filteredSummary.revenue)}
            </span>
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[190px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="ابحث باسم المنتج أو الكود أو الماركة..."
            className="w-full h-9 pr-9 pl-3 rounded-full bg-cream/60 border border-border text-xs text-ink placeholder:text-ink-muted/70 focus:outline-none focus:border-burgundy"
          />
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-cream/60 border border-border">
          {deptOptions.map((opt) => {
            const active = deptFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => handleDeptChange(opt.key)}
                className={`h-7 px-3 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                  active
                    ? "bg-burgundy text-cream shadow-sm"
                    : "text-ink-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-ink-muted mr-auto font-num">
          {totalRows} منتج
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border">
        <table className="w-full min-w-[820px] border-collapse text-xs">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="bg-cream/70">
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  const sorted = header.column.getIsSorted();
                  return (
                    <th
                      key={header.id}
                      className="px-3 py-2.5 text-right text-[10px] font-semibold text-ink-muted whitespace-nowrap border-b border-border select-none"
                    >
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 hover:text-burgundy transition cursor-pointer"
                          title="ترتيب"
                        >
                          {flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                          {sorted === "asc" ? (
                            <ArrowUp className="w-3 h-3 text-burgundy" />
                          ) : sorted === "desc" ? (
                            <ArrowDown className="w-3 h-3 text-burgundy" />
                          ) : (
                            <ArrowUpDown className="w-3 h-3 opacity-50" />
                          )}
                        </button>
                      ) : (
                        flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-border/70">
            {pageRows.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-xs text-ink-muted"
                >
                  لا توجد منتجات مطابقة للبحث أو الفلتر الحالي
                </td>
              </tr>
            ) : (
              pageRows.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-cream/40 transition-colors"
                >
                  {row.getAllCells().map((cell) => (
                    <td
                      key={cell.id}
                      className="px-3 py-2.5 align-middle whitespace-nowrap"
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-ink-muted">
        <p className="font-num">
          عرض {from}–{to} من {totalRows} منتج
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
            aria-label="الصفحة السابقة"
            className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted flex items-center justify-center hover:border-burgundy hover:text-burgundy disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <span className="px-2 font-num font-semibold text-ink">
            {currentPage + 1} / {pageCount}
          </span>
          <button
            type="button"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
            aria-label="الصفحة التالية"
            className="w-8 h-8 rounded-full border border-border bg-card text-ink-muted flex items-center justify-center hover:border-burgundy hover:text-burgundy disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
