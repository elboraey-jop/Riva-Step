export function slugifyProductName(name: string): string {
  const cleaned = name
    .trim()
    .toLowerCase()
    .replace(/['"`’]/g, "")
    .replace(/[^\p{L}\p{N}\s-]+/gu, " ")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned || "piece";
}

export function createUniqueProductSlug(
  name: string,
  existingSlugs: Iterable<string>
): string {
  const used = new Set(
    Array.from(existingSlugs, (s) => s.trim().toLowerCase()).filter(Boolean)
  );
  const base = slugifyProductName(name);
  if (!used.has(base)) return base;

  let suffix = 2;
  while (used.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export function decodeSlugParam(raw: string): string {
  try {
    return decodeURIComponent(raw).trim();
  } catch {
    return raw.trim();
  }
}

export function getProductHref(product: { id: string; slug?: string }): string {
  const key = (product.slug || product.id).trim();
  return `/shop/${encodeURIComponent(key)}`;
}
