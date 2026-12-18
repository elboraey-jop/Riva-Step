# Riva Step — Women's Handbags & Footwear

Luxury online-only women's handbags and footwear storefront with a dedicated Arabic RTL Admin Dashboard, powered by **Next.js 16**, **Firebase Authentication**, **Cloud Firestore**, and **Cloudinary**.

## Features

- **Storefront (`/`)**: English editorial boutique featuring *On The Rail* 3D hanging bags hero, levitating footwear stage, category-free independent product catalog (`/shop`, `/shop/bags`, `/shop/shoes`), quick-inspect studio modal, persistent cart drawer, wishlist, checkout (`COD` / `InstaPay` / Mobile Wallet), and order tracking (`/track`).
- **Admin Panel (`/admin`)**: Full Arabic RTL management suite secured by Firebase Authentication:
  - Dashboard overview, sales breakdown, 7-day chart & low-stock alerts (`/admin`)
  - Live orders management & printable Riva Step waybills (`/admin/orders`, `/admin/orders/new`)
  - Standalone product management with signed Cloudinary uploads (`/admin/products`)
  - Homepage & shop ordering controls (`/admin/merchandising`)
  - 27 Egyptian governorates shipping fees & threshold (`/admin/shipping`)
  - Payment accounts, social links, promo codes & Firestore cloud sync (`/admin/settings`)

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.local.example` to `.env.local` and fill in your Firebase and Cloudinary keys:
   ```bash
   cp .env.local.example .env.local
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```

## Deploying to Vercel

1. Import this repository in Vercel (`Framework Preset: Next.js`).
2. Add the following **Environment Variables** in Vercel **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
3. Deploy Firestore rules when updated:
   ```bash
   firebase deploy --only firestore:rules
   ```
