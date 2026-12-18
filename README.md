# Riva Step — Women's Handbags & Footwear

Luxury online-only women's handbags and footwear storefront with a dedicated Arabic RTL Admin Dashboard, powered by **Next.js 16**, **Firebase Authentication**, **Cloud Firestore**, **Firebase Admin SDK**, and **Cloudinary**.

## Features

- **Storefront (`/`)**: English editorial boutique featuring *On The Rail* 3D hanging bags hero, levitating footwear stage, category-free independent product catalog (`/shop`, `/shop/bags`, `/shop/shoes`), quick-inspect studio modal, persistent cart drawer, wishlist, guest checkout (`COD` / `InstaPay` / Mobile Wallet with optional transfer reference & receipt upload), Egyptian mobile validation, secure order tracking (`/track`), live client reviews, and database-backed contact inquiries (`/contact`).
- **SEO, Security & Performance**:
  - Server-side `generateMetadata`, Open Graph, Twitter cards, and `Product` JSON-LD on `/shop/[id]`
  - Dynamic `/sitemap.xml` and `/robots.txt`
  - Custom branded `not-found.tsx`, `error.tsx` (with optional Sentry envelope reporting), and `loading.tsx`
  - Security Headers + Content Security Policy (CSP) in `next.config.ts`
  - Rate limiting (Upstash Redis REST with in-memory fallback) & optional Cloudflare Turnstile verification
  - Lightweight WebP imagery + Cloudinary `f_auto,q_auto` transformations & orphaned image cleanup
  - Optional Meta Pixel + CAPI, TikTok Pixel, and GA4 event tracking (`ViewContent`, `AddToCart`, `InitiateCheckout`, `Purchase`)
- **Admin Panel (`/admin`)**: Full Arabic RTL management suite secured by Firebase Authentication & hardened Firestore rules:
  - Dashboard overview, sales breakdown, 7-day chart & low-stock alerts (`/admin`)
  - Paginated orders management, UTF-8 CSV export for couriers, receipt proof inspection, printable Riva Step waybills & atomic stock restoration on cancel (`/admin/orders`, `/admin/orders/new`)
  - Standalone product management with signed Cloudinary uploads, `public_id` tracking & delete confirmations (`/admin/products`)
  - Homepage & shop ordering controls (`/admin/merchandising`)
  - 27 Egyptian governorates shipping fees & threshold (`/admin/shipping`)
  - Payment accounts, social links, advanced multi-coupon CRUD, live customer reviews CRUD, contact messages inbox & guarded Firestore sync (`/admin/settings`)
- **CI**: Ready-to-enable GitHub Actions workflow template (`docs/github-actions-ci.yml`) runs `npx tsc --noEmit`, `npm run lint`, and `npm run build` on every push and PR to `main` (copy it to `.github/workflows/ci.yml` in GitHub UI or after running `gh auth refresh -s workflow`).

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
2. Add the **Required** environment variables in Vercel **Project Settings → Environment Variables**:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`
3. Add the **Recommended Production** variable to unlock atomic Firestore stock transactions, server-verified order pricing/coupons, stock restoration on cancellation, and cross-device `/track` lookups:
   - `FIREBASE_SERVICE_ACCOUNT_JSON` (or `FIREBASE_CLIENT_EMAIL` + `FIREBASE_PRIVATE_KEY`)
4. Optional integrations (see [`.env.local.example`](.env.local.example)):
   - Rate limiting & anti-bot: `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TURNSTILE_SECRET_KEY`
   - Instant order alerts: `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `ADMIN_NOTIFY_EMAIL`
   - Analytics & monitoring: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_META_PIXEL_ID`, `META_CONVERSIONS_API_ACCESS_TOKEN`, `NEXT_PUBLIC_TIKTOK_PIXEL_ID`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_SENTRY_DSN`
5. Deploy Firestore rules when updated:
   ```bash
   firebase deploy --only firestore:rules
   ```
