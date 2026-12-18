import { SEED_PRODUCTS, SEED_SETTINGS } from "@/data/seed";
import type { Product, SiteSettings } from "@/types/store";

type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { nullValue: null }
  | { arrayValue: { values?: FsValue[] } }
  | { mapValue: { fields?: Record<string, FsValue> } };

function decodeFsValue(val: FsValue | undefined): unknown {
  if (!val) return undefined;
  if ("stringValue" in val) return val.stringValue;
  if ("integerValue" in val) return Number(val.integerValue);
  if ("doubleValue" in val) return Number(val.doubleValue);
  if ("booleanValue" in val) return val.booleanValue;
  if ("nullValue" in val) return null;
  if ("arrayValue" in val) {
    return (val.arrayValue.values ?? []).map((v) => decodeFsValue(v));
  }
  if ("mapValue" in val) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val.mapValue.fields ?? {})) {
      out[k] = decodeFsValue(v);
    }
    return out;
  }
  return undefined;
}

function decodeFsDoc<T>(doc: { fields?: Record<string, FsValue> }): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(doc.fields ?? {})) {
    out[k] = decodeFsValue(v);
  }
  return out as T;
}

export async function getServerProducts(): Promise<Product[]> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return SEED_PRODUCTS;

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/products?pageSize=200`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return SEED_PRODUCTS;
    const json = (await res.json()) as {
      documents?: Array<{ fields?: Record<string, FsValue> }>;
    };
    if (!json.documents?.length) return SEED_PRODUCTS;
    return json.documents
      .map((d) => decodeFsDoc<Product>(d))
      .filter((p) => Boolean(p?.id))
      .sort((a, b) => (a.shopOrder ?? 999) - (b.shopOrder ?? 999));
  } catch {
    return SEED_PRODUCTS;
  }
}

export async function getServerProductById(id: string): Promise<Product | null> {
  const products = await getServerProducts();
  return products.find((p) => p.id === id || p.slug === id) ?? null;
}

export async function getServerSettings(): Promise<SiteSettings> {
  const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) return SEED_SETTINGS;

  try {
    const res = await fetch(
      `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/(default)/documents/config/settings`,
      { next: { revalidate: 60 } }
    );
    if (!res.ok) return SEED_SETTINGS;
    const json = (await res.json()) as { fields?: Record<string, FsValue> };
    if (!json.fields) return SEED_SETTINGS;
    return { ...SEED_SETTINGS, ...decodeFsDoc<SiteSettings>(json) };
  } catch {
    return SEED_SETTINGS;
  }
}
