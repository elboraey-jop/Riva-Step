import type { Metadata, Viewport } from "next";
import { Alexandria, Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { RivaStoreProvider } from "@/context/RivaStoreContext";
import { StorefrontChrome } from "@/components/StorefrontChrome";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans-en",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-editorial",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

const alexandria = Alexandria({
  variable: "--font-alexandria",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "https://rivastep.eg"
  ),
  title: "Riva Step — Women's Bags & Footwear",
  description:
    "Online women's luxury bags & footwear boutique in Egypt. Nationwide delivery in 2–4 days with inspection before payment.",
  icons: {
    icon: "/brand/favicon-circle.png",
    apple: "/brand/favicon-circle.png",
  },
  openGraph: {
    siteName: "Riva Step",
    type: "website",
    title: "Riva Step — Women's Bags & Footwear",
    description:
      "Online women's luxury bags & footwear boutique in Egypt. Nationwide delivery in 2–4 days with inspection before payment.",
    images: ["/images/bags/bag-burgundy-crescent.jpg"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#FAF5F0",
};

const PRELOAD_HERO_IMAGES = [
  "/images/bags/cutouts/bag-burgundy-crescent.webp",
  "/images/bags/cutouts/bag-noir-moon.webp",
  "/images/bags/cutouts/bag-ivory-quilted.webp",
  "/images/bags/cutouts/bag-caramel-tote.webp",
  "/images/bags/cutouts/bag-blush-bowler.webp",
  "/images/bags/cutouts/bag-espresso-saddle.webp",
  "/images/bags/cutouts/bag-champagne-clutch.webp",
  "/images/shoes/cutouts/adidas-samba-cream.webp",
  "/images/shoes/cutouts/nb-530-blush.webp",
  "/images/shoes/cutouts/nike-court-lift.webp",
  "/images/shoes/cutouts/dior-b22-white.webp",
  "/images/shoes/cutouts/nb-9060-soft.webp",
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${plusJakarta.variable} ${cormorant.variable} ${alexandria.variable}`}
    >
      <head>
        {PRELOAD_HERO_IMAGES.map((href) => (
          <link
            key={href}
            rel="preload"
            as="image"
            type="image/webp"
            href={href}
            fetchPriority="high"
          />
        ))}
      </head>
      <body className="font-sans bg-cream text-ink antialiased selection:bg-burgundy selection:text-cream min-h-screen flex flex-col">
        <AnalyticsScripts />
        <RivaStoreProvider>
          <StorefrontChrome>{children}</StorefrontChrome>
        </RivaStoreProvider>
      </body>
    </html>
  );
}
