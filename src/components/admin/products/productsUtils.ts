import type { ShoeSizeStock } from "@/types/store";

export type AdminProductTab = "bags" | "shoes" | "all";

export const DEFAULT_SHOE_SIZES: ShoeSizeStock[] = [36, 37, 38, 39, 40, 41].map(
  (size) => ({ size, stock: 3 })
);
