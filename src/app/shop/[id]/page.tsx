import React from "react";
import type { Metadata } from "next";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { getServerProductById } from "@/lib/serverCatalog";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const product = await getServerProductById(id);

  if (!product) {
    return {
      title: "Piece Not Found — Riva Step",
      description: "Explore curated women's bags and footwear at Riva Step.",
    };
  }

  const image = product.images[0] || "/images/bags/bag-burgundy-crescent.jpg";
  const description =
    product.descriptionAr ||
    `${product.nameEn} by ${product.brand}. Nationwide delivery across Egypt with inspection before payment.`;

  return {
    title: `${product.nameEn} — Riva Step`,
    description,
    openGraph: {
      title: `${product.nameEn} — Riva Step`,
      description,
      type: "website",
      images: [{ url: image, alt: product.nameEn }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${product.nameEn} — Riva Step`,
      description,
      images: [image],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getServerProductById(id);
  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL || "https://rivastep.eg"
  ).replace(/\/$/, "");

  const jsonLd = product
    ? {
        "@context": "https://schema.org",
        "@type": "Product",
        name: product.nameEn,
        image: product.images.map((img) =>
          img.startsWith("http") ? img : `${baseUrl}${img}`
        ),
        description:
          product.descriptionAr ||
          `${product.nameEn} curated by Riva Step.`,
        brand: {
          "@type": "Brand",
          name: product.brand,
        },
        offers: {
          "@type": "Offer",
          url: `${baseUrl}/shop/${encodeURIComponent(product.slug || product.id)}`,
          priceCurrency: "EGP",
          price: product.price,
          availability:
            product.stock > 0
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <ProductDetailClient id={id} initialProduct={product ?? undefined} />
    </>
  );
}
