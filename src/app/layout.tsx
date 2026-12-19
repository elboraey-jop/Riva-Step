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
      <body className="font-sans bg-cream text-ink antialiased selection:bg-burgundy selection:text-cream min-h-screen flex flex-col">
        <AnalyticsScripts />
        <RivaStoreProvider>
          <StorefrontChrome>{children}</StorefrontChrome>
        </RivaStoreProvider>
      </body>
    </html>
  );
}
