import type { MetadataRoute } from "next";
import { getServerProducts } from "@/lib/serverCatalog";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://rivastep.eg"
  ).replace(/\/$/, "");

  const staticPaths = [
    "",
    "/shop",
    "/shop/bags",
    "/shop/shoes",
    "/track",
    "/contact",
    "/about",
    "/privacy",
    "/refund-policy",
    "/terms",
  ];

  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = staticPaths.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: now,
    changeFrequency: path === "" || path.startsWith("/shop") ? "daily" : "monthly",
    priority: path === "" ? 1 : path.startsWith("/shop") ? 0.9 : 0.6,
  }));

  const products = await getServerProducts();
  const productEntries: MetadataRoute.Sitemap = products
    .filter((p) => p.active)
    .map((p) => ({
      url: `${baseUrl}/shop/${encodeURIComponent(p.slug || p.id)}`,
      lastModified: p.createdAt ? new Date(p.createdAt) : now,
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  return [...staticEntries, ...productEntries];
}
