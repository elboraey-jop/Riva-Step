import type { Product } from "@/types/store";

const COLOR_FAMILIES: Record<string, string[]> = {
  black: ["black", "onyx", "obsidian", "jet", "charcoal", "noir", "اسود", "أسود"],
  white: ["white", "chalk", "sail", "snow", "alabaster", "ابيض", "أبيض"],
  cream: [
    "cream",
    "ivory",
    "beige",
    "ecru",
    "sand",
    "oat",
    "bone",
    "off-white",
    "offwhite",
    "vanilla",
    "champagne",
    "كريمي",
    "بيج",
    "اوف وايت",
    "أوف وايت",
    "عاجي",
  ],
  brown: [
    "brown",
    "espresso",
    "mocha",
    "chocolate",
    "tan",
    "camel",
    "cognac",
    "taupe",
    "ebene",
    "chestnut",
    "coffee",
    "بني",
    "جملي",
    "كافيه",
    "شوكولاته",
    "موكا",
    "هافان",
  ],
  grey: ["grey", "gray", "silver", "slate", "ash", "graphite", "metallic", "رمادي", "رصاصي", "فضي"],
  blue: ["blue", "navy", "cobalt", "denim", "sky", "indigo", "teal", "baby-blue", "ازرق", "أزرق", "كحلي", "سماوي", "جينز"],
  red: ["red", "burgundy", "wine", "maroon", "bordeaux", "crimson", "cherry", "scarlet", "احمر", "أحمر", "نبيتي", "عنابي"],
  pink: ["pink", "rose", "blush", "mauve", "coral", "fuchsia", "magenta", "بمبي", "بينك", "وردي", "روز"],
  green: ["green", "olive", "sage", "emerald", "mint", "forest", "khaki", "اخضر", "أخضر", "زيتي", "منت"],
  yellow: ["yellow", "gold", "golden", "mustard", "amber", "lemon", "اصفر", "أصفر", "دهبي", "ذهبي"],
  purple: ["purple", "lilac", "lavender", "plum", "violet", "موف", "بنفسجي"],
  orange: ["orange", "rust", "terracotta", "peach", "برتقالي", "اورانج"],
};

const ALL_COLOR_TERMS = new Map<string, string>();
for (const [family, terms] of Object.entries(COLOR_FAMILIES)) {
  for (const term of terms) {
    ALL_COLOR_TERMS.set(term, family);
  }
}

const STOP_WORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "edition",
  "classic",
  "women",
  "womens",
  "men",
  "new",
  "limited",
  "original",
  "premium",
  "shoe",
  "shoes",
  "sneaker",
  "sneakers",
  "bag",
  "bags",
  "handbag",
]);

const BRAND_ALIASES: Record<string, string> = {
  lv: "louis vuitton",
  "louis vuitton": "louis vuitton",
  nb: "new balance",
  "new balance": "new balance",
  ysl: "saint laurent",
  "saint laurent": "saint laurent",
  mk: "michael kors",
  "michael kors": "michael kors",
  ck: "calvin klein",
  "calvin klein": "calvin klein",
};

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[()[\]{},.;:!?/\\]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeBrand(brand: string): string {
  const cleaned = normalizeText(brand);
  return BRAND_ALIASES[cleaned] ?? cleaned;
}

function tokenize(value: string): string[] {
  return normalizeText(value)
    .split(/[\s-]+/)
    .filter((t) => t.length > 0);
}

interface ParsedProductFeatures {
  brand: string;
  modelBase: string;
  modelTokens: Set<string>;
  colorTerms: Set<string>;
  colorFamilies: Set<string>;
  availableSizes: number;
  totalStock: number;
  inStock: boolean;
}

function extractColorInfo(raw: string): {
  terms: Set<string>;
  families: Set<string>;
} {
  const terms = new Set<string>();
  const families = new Set<string>();
  const norm = normalizeText(raw);

  // Check multi-word color terms first
  for (const [term, family] of ALL_COLOR_TERMS.entries()) {
    if (term.includes(" ") || term.includes("-")) {
      if (norm.includes(term)) {
        terms.add(term);
        families.add(family);
      }
    }
  }

  for (const token of tokenize(raw)) {
    const family = ALL_COLOR_TERMS.get(token);
    if (family) {
      terms.add(token);
      families.add(family);
    }
  }

  return { terms, families };
}

function parseProductFeatures(product: Product): ParsedProductFeatures {
  const brand = normalizeBrand(product.brand || "");
  const brandTokens = new Set(tokenize(brand));

  // Split "Adidas Spezial - Navy-Blue" into model + color segments
  const parts = (product.nameEn || "")
    .split(/\s+[-–—|]\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const rawModelPart = parts[0] || product.nameEn || "";
  const rawColorPart = parts.slice(1).join(" ");

  const colorFromColorPart = extractColorInfo(rawColorPart);
  const colorFromName = extractColorInfo(`${product.nameEn} ${product.nameAr}`);

  const colorTerms = new Set<string>([
    ...colorFromColorPart.terms,
    ...colorFromName.terms,
  ]);
  const colorFamilies = new Set<string>([
    ...colorFromColorPart.families,
    ...colorFromName.families,
  ]);

  // If no color detected in name, lightly scan Arabic description
  if (colorFamilies.size === 0 && product.descriptionAr) {
    const colorFromDesc = extractColorInfo(product.descriptionAr);
    colorFromDesc.terms.forEach((t) => colorTerms.add(t));
    colorFromDesc.families.forEach((f) => colorFamilies.add(f));
  }

  const rawModelTokens = tokenize(rawModelPart).filter(
    (t) => !STOP_WORDS.has(t) && !colorTerms.has(t)
  );
  const modelWithoutBrand = rawModelTokens.filter((t) => !brandTokens.has(t));

  // Normalized base string for exact same-model (colorway) matching
  const modelBase = rawModelTokens.join(" ").trim();
  const modelTokens = new Set(
    modelWithoutBrand.length > 0 ? modelWithoutBrand : rawModelTokens
  );

  // Stock & available sizes
  let availableSizes = 0;
  let totalStock = 0;
  const sizes = product.shoeSpecs?.sizes ?? [];
  if (sizes.length > 0) {
    for (const s of sizes) {
      if (s.stock > 0) {
        availableSizes += 1;
        totalStock += s.stock;
      }
    }
  } else if (product.stock > 0) {
    totalStock = product.stock;
  }

  return {
    brand,
    modelBase,
    modelTokens,
    colorTerms,
    colorFamilies,
    availableSizes,
    totalStock,
    inStock: totalStock > 0,
  };
}

function setOverlapCount(a: Set<string>, b: Set<string>): number {
  let count = 0;
  for (const item of a) {
    if (b.has(item)) count += 1;
  }
  return count;
}

export function getSmartRelatedProducts(
  current: Product,
  allProducts: Product[],
  limit = 4
): Product[] {
  const candidates = allProducts.filter(
    (p) =>
      p.active &&
      p.id !== current.id &&
      p.department === current.department
  );

  if (candidates.length === 0) return [];

  const target = parseProductFeatures(current);

  const scored = candidates.map((candidate) => {
    const feat = parseProductFeatures(candidate);
    let score = 0;

    // 1. Exact same model (other colorways of the same shoe/bag) -> ALWAYS FIRST
    const sameModelBase =
      target.modelBase.length > 0 &&
      feat.modelBase.length > 0 &&
      target.modelBase === feat.modelBase;

    const sameBrand =
      target.brand.length > 0 &&
      feat.brand.length > 0 &&
      target.brand === feat.brand;

    if (sameModelBase) {
      score += 1000;
    } else if (target.modelTokens.size > 0 && feat.modelTokens.size > 0) {
      // Partial model/name overlap (e.g., Dunk Low vs Dunk High, Campus vs Campus 00s)
      const sharedTokens = setOverlapCount(target.modelTokens, feat.modelTokens);
      if (sharedTokens > 0) {
        const union =
          target.modelTokens.size + feat.modelTokens.size - sharedTokens;
        const jaccard = sharedTokens / Math.max(1, union);
        score += Math.round(jaccard * 350);

        // Extra boost for sharing the leading model identifier token
        const firstTarget = [...target.modelTokens][0];
        const firstCand = [...feat.modelTokens][0];
        if (firstTarget && firstTarget === firstCand) {
          score += 120;
        }
        // Extra boost when sharing numeric model codes (e.g., 9060, 550, 1906, p6000)
        for (const t of target.modelTokens) {
          if (/\d/.test(t) && feat.modelTokens.has(t)) {
            score += 110;
          }
        }
      }
    }

    // 2. Same brand
    if (sameBrand) {
      score += 250;
    }

    // 3. Color similarity (exact color terms first, then same color family)
    const sharedColorTerms = setOverlapCount(target.colorTerms, feat.colorTerms);
    const sharedColorFamilies = setOverlapCount(
      target.colorFamilies,
      feat.colorFamilies
    );
    score += Math.min(sharedColorTerms * 70, 180);
    score += Math.min(sharedColorFamilies * 35, 90);

    // 4. Subtle price proximity bonus
    if (current.price > 0 && candidate.price > 0) {
      const diffRatio =
        Math.abs(candidate.price - current.price) / current.price;
      if (diffRatio <= 0.2) score += 25;
      else if (diffRatio <= 0.4) score += 10;
    }

    // 5. Availability & merchandising tie-breaker
    if (!feat.inStock) {
      score -= 500;
    } else if (candidate.department === "shoes") {
      score += Math.min(feat.availableSizes, 6) * 2;
      score += Math.min(feat.totalStock, 10) * 0.5;
    }

    return {
      product: candidate,
      score,
      availableSizes: feat.availableSizes,
      totalStock: feat.totalStock,
    };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.availableSizes !== a.availableSizes) {
      return b.availableSizes - a.availableSizes;
    }
    if (b.totalStock !== a.totalStock) return b.totalStock - a.totalStock;
    return a.product.shopOrder - b.product.shopOrder;
  });

  return scored.slice(0, limit).map((item) => item.product);
}
