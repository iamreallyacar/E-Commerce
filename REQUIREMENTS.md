# Requirements

## Goal
Build an online store for **Hoshizora Camp Supply**, a fictional small camping shop near the Fuji Five Lakes in Japan. Customers can browse products, pay for an order using Stripe test payments, and track their orders from a phone or computer. Staff can manage products, categories, and orders, and see a shop overview with sales and low stock. A live demo lets anyone try the store as a customer or staff member.

## Non-Goals
- Real payments or handling real money (test payments only)
- Checking out without an account
- Shipping outside Japan, choosing a delivery date/time, sending an order to someone other than the customer, or changing an order's address after placement
- Saved payment cards, shipping charges, tax, receipts, invoices, parcel tracking numbers
- Sales reports by date range, ordering restocks from suppliers
- Real outbound email delivery (SMTP/external mail providers), email verification, changing account email, self-service password reset for staff or seeded demo accounts, OAuth/social login, remembered devices
- More than one saved shipping address
- Partial refunds, cancelling or refunding shipped or delivered orders, or arbitrary webhook payload replay
- Uploading product pictures or 3D models (link by web address instead), server-side saved campsite layouts, or permanently deleting products/variants with order history (take off sale instead)
- Creating staff accounts in the store, staff managing customer accounts, or customers deleting their own account
- Multi-dimensional variant option matrices (e.g. separate Size × Color attribute builders), nested categories, multi-category products, reviews/ratings, wishlists, discount codes/coupons, multiple currencies/languages, personalized/ML recommendations, external postcode/search APIs, or multi-vendor features

## Domain Rules
- **Roles:** Visitor (logged out), Customer (shops and tracks orders), Staff member (manages products, categories, and orders; cannot shop).
- **Variant (SKU):** A purchasable option of a product (e.g. `"2P / Olive"` with unique SKU and whole-yen price). Every product has at least one variant.
- **Stock & Availability:** Stock is units not yet sold; Available is stock minus units currently held for paying customers; Low stock is `<= 5` in stock for an on-sale variant (counting held units).
- **Inventory ledger:** An append-only record of every stock change (`seed`, `sale`, `refund_restock`, `staff_adjustment`) linked to its variant and order/reason.
- **Prices:** Whole Japanese yen (e.g. `¥2,400`), minimum `¥50`.
- **Shipping address:** 7-digit Japan postcode (`401-0301`), prefecture (47 Japanese prefectures), city, street address (all required), plus optional building/room.
- **On sale:** Visible to customers; staff can take products off sale and put them back.

## v1

### Slice 1 — Walking Skeleton
- [x] Product list and product page displaying starting product, price in yen, and availability
- [x] Demo customer login with session cookie
- [x] Add product to cart and view cart
- [x] Enter Japanese shipping address, review order, and pay with Stripe test card on Stripe Checkout
- [x] Receive Stripe webhook notice and display order confirmation as "Paid"
- [x] Refuse live-mode Stripe keys at build/start and enforce HTTPS on live demo

### Slice 2 — Accounts
- [x] Register a customer account (name, unique case-insensitive email, password >= 8 chars, validation errors)
- [x] Log in (case-insensitive email, generic error on wrong email/password, 7-day session persistence) and log out
- [x] Require login for profile and order history
- [x] Password safety: never display passwords in staff tools; 15-minute lockout after 10 wrong attempts per email+connection (same behavior for non-existent emails)
- [x] Staff accounts: only staff can open staff tools; staff cannot shop (no cart/checkout/profile, visitor cart emptied on staff login); no UI to create/promote staff
- [x] Customer profile: view and edit name and optional saved shipping address with validation

### Slice 3 — Catalogue
- [x] Browse products on sale 20 per page; hide off-sale products (old product URL says no longer available); mark 0-available products as out of stock
- [x] Case-insensitive product name search with empty-state message
- [x] Filter by category and price range, sort by newest (default), price low-to-high, or price high-to-low, preserving filters/sort across pages
- [x] Product page shows all pictures (or "no picture available" note), description, price, stock status, and disables add-to-cart when out of stock
- [x] Category list and per-category product view

### Slice 4 — Cart
- [x] Add, merge duplicate lines, update quantity (positive integers only), and remove items
- [x] Enforce available stock limits on add, cart view, and checkout start (including off-sale products and last-unit race at payment start)
- [x] Show current store prices and subtotal; lock prices once paying starts; ignore client-tampered prices
- [x] Persist cart across visits (account cart across devices, visitor cart in browser); merge visitor cart into account cart on login; clear browser cart on logout

### Slice 5 — Checkout & Orders
- [x] Require login and non-empty cart to check out (redirect to login/register and continue with merged cart)
- [x] Pre-fill checkout address from saved profile address without overwriting saved profile on one-off edits; validate postcode and Japanese prefecture
- [x] Review step showing items, quantities, prices, total (no shipping/tax), and address; allow going back to edit
- [x] Test payments only: declined test card keeps cart and shows failure; non-test card refused; unreachable payment service holds no stock and keeps cart
- [x] Stock holds: hold units for 30 minutes on Pay; cancel unpaid order and release holds after 30 minutes (unless payment already completed at minute 29); cancel prior pending order when starting a new payment
- [x] Confirmation page shows "payment being confirmed" before webhook arrives and "paid" once accepted
- [x] Customer order history (newest first, paid/shipped/delivered only, hides pending/cancelled, snapshots product name/price/address, blocks viewing others' orders)
- [x] Order status transitions: staff can only move `paid -> shipped -> delivered` one step at a time

### Slice 6 — Staff Tools
- [x] Manage products: add, edit (refuse stock below held count, min price ¥50, validation), take off sale / put back on sale
- [x] Manage categories: add (case-insensitive unique), rename, delete (refuse if any products belong to it, including off-sale)
- [x] Manage orders: list all orders newest first, filter by status, view full order + customer details, advance status
- [x] Staff overview: total revenue and order count (paid/shipped/delivered only) and low-stock list (on-sale products with <= 5 in stock)

### Slice 7 — Quality & Live Demo
- [x] Clear inline validation errors without losing user input
- [x] Responsive layout at 360px (phone) and 1366px (laptop) with no horizontal scrolling
- [x] Full demo seed (>= 30 products in >= 5 categories, >= 2 low stock, >= 1 out of stock, demo customer & staff accounts)
- [x] Automatic 24-hour demo reset (restores starting data, clears new accounts/sessions/pending orders, preserves visitor browser cart and marks removed products unavailable)

## v2

### Slice 1 — Product Variants (SKUs), Per-Variant Holds & Inventory Ledger
- [x] Flat `1..N` variants per product (`sku` case-insensitive unique, `label`, price >= ¥50, `onSale`); single-option products have one default variant; demo seed includes multi-variant camping gear
- [x] Storefront variant UX: product cards show price (or "from ¥X" when on-sale variants differ) and combined availability; product page lets customers select an on-sale variant, displays its SKU, price, and stock status, and disables add-to-cart when out of stock
- [x] Per-variant cart, checkout, holds, and orders: cart lines, stock holds, 30-minute hold expiry, last-unit race protection, and order line snapshots operate per variant (snapshotting product name, variant label, SKU, and price)
- [x] Immutable inventory ledger: every stock change (`seed`, `sale`, `refund_restock`, `staff_adjustment`) atomically appends a ledger entry alongside updating variant stock; stock never drops below held units
- [x] Staff variant & ledger tools: manage variants per product (add, edit, take off/put back on sale, adjust stock with a reason), view read-only per-variant inventory ledger history, and list low-stock on-sale variants (`<= 5` in stock) on the staff overview

### Slice 2 — Order Cancellations, Stripe Refunds & Webhook Event Inspector
- [x] Persist Stripe payment intent on payment completion and store verified incoming Stripe webhook events (`stripe_event_id` unique for idempotent handling, event type, linked order, processing status/error, received timestamp)
- [x] Full order cancellation & Stripe refund: customers (own `paid` orders) and staff (any `paid` order) can cancel before `shipped`, moving `paid -> refund_pending -> refunded` with idempotent Stripe refunds, preventing `shipped` vs `cancel` races, and atomically restocking variant units with a `refund_restock` ledger entry on refund completion
- [x] Customer order history displays `refund_pending` and `refunded` orders with clear status; staff overview revenue and order counts exclude `refunded` orders
- [x] Staff Webhook Event Inspector: read-only staff list of verified Stripe webhook events newest first (status, event type, linked order, summary, error) with safe retry for internally failed processing

### Slice 3 — Transactional Outbox Emails, Password Reset & Demo Inbox
- [x] Transactional outbox: order confirmation, refund/cancellation, and password-reset emails are enqueued in the same database transaction as the triggering state change and drained asynchronously (`pending -> sent / failed` with retry tracking) through a pluggable email transport
- [x] In-App Demo Inbox: demo mailbox page listing delivered emails (recipient, subject, timestamp, rendered body/links) filterable by recipient email; cleared on 24-hour demo reset
- [x] Customer password reset: "Forgot password" form with generic response (no account enumeration), single-use 30-minute token stored as SHA-256 hash only, reset form enforcing password >= 8 chars, invalidating all active sessions on reset; blocked for staff accounts and seeded demo accounts
- [x] Staff outbox visibility: staff can inspect email delivery status and retries for orders

### Slice 4 — PostgreSQL Full-Text/Fuzzy Search & Japanese Postcode Auto-Fill
- [x] PostgreSQL full-text and fuzzy search: searches product names, descriptions, category names, and variant labels/SKUs with relevance ranking (name/SKU weighted above description) and typo tolerance (`pg_trgm`), preserving category/price filters, sort order, and pagination
- [x] Japanese postcode auto-fill: local offline Japan Post lookup (no external runtime API, preserved across 24-hour demo reset) that auto-fills prefecture, city, and town/street prefix from a valid 7-digit postcode on profile and checkout forms while keeping fields editable and showing a clear non-blocking note when not found

## v3

### Slice 1 — Brand & Full-App Visual Overhaul
- [x] Dedicated light-only brand theme for Hoshizora Camp Supply (warm washi/stone canvas, sumi-charcoal ink, muted forest/dusk-indigo outdoor accents harmonized with the golden-hour product photography, refined typography, no OS dark-mode `#0a0a0a` override)
- [x] Cohesive visual overhaul across the entire app: header/navigation, storefront catalogue (straight into catalogue, no bulky hero), category pages, product pages, cart, checkout/review, order history/detail, auth/profile, demo inbox, and staff tools
- [x] Refined product cards, filter/search bar, badges (out of stock, low stock, order status), forms, tables, and empty/error states with consistent spacing, hierarchy, and contrast
- [x] Preserves all existing functionality, accessibility, and responsive layout at 360px (phone) and 1366px (laptop) with no horizontal scrolling

### Slice 2 — Product Media Gallery & 360° Spin Viewer
- [x] Store optional ordered 360° spin frame URLs (`spinFrames`) per product alongside `pictures` (URL-based, no file upload); staff can view/edit spin frame URLs on product forms and products without spin frames degrade cleanly to the standard photo gallery
- [x] Copy/wire the 4 renders (`hero`, `alt`, `back`/`top`, `detail`) and 36 `.webp` 360° spin frames per product from `hoshizora-camp-supply/` into `public/pictures/` and the demo seed (preserving the "No picture available" fallback when a product has no pictures)
- [x] Product detail page gallery: large primary stage with thumbnail strip for switching between the 4 renders and an interactive **360°** mode (mouse drag, touch swipe, keyboard left/right arrows, and auto-spin toggle) that lazy-loads spin frames on demand without blocking initial page load
- [x] Catalogue product cards display the primary render with a subtle `360°` indicator badge when spin frames are available

## v4

### Slice 1 — Lake Kawaguchi Weather Service, Atmospheric Theme & 48-Hour Time Machine
- [x] Server-side Lake Kawaguchi (`35.50°N, 138.76°E`) 48-hour hourly weather & astronomy service (temperature in °C, precipitation, cloud cover, wind, solar phase, and moon illumination) with server-side caching (TTL) and a deterministic offline fallback when upstream weather data is unavailable or disabled
- [x] Deterministic atmospheric mood engine mapping any forecast hour to one of four cohesive storefront themes (`clear-day`, `rain`, `dusk`, `starlit-night`) applied via CSS tokens and lightweight ambient visuals (subtle rain / starfield), keeping accessible contrast and ignoring OS dark-mode overrides
- [x] Compact Fuji Live Conditions & 48-Hour Time Machine bar at the top of the storefront showing temperature, sky/weather summary, moon status, and JST hour, with a scrubbable 48-hour slider, quick reset to Live, persistence across storefront navigation, and clean responsive layout at 360px and 1366px with no horizontal scrolling

### Slice 2 — Weather-Reactive Gear Picks & Temperature-Matched Catalogue
- [x] Store optional weather-suitability metadata per product (`weatherTags` such as `rain`, `stargazing`, `cold-night`, `clear-day`, `wind`, and optional comfort temperature rating `tempRatingC`), seeded across the demo catalogue and editable on staff product forms
- [x] Weather-reactive storefront picks: highlight on-sale gear suited to the active (live or time-machine) Lake Kawaguchi hour with clear condition reasons (e.g. waterproof shelter/dry bags in rain; red-light headlamps and sleeping gear rated for tonight's temperature on clear/cold nights), updating live as the time machine is scrubbed without breaking existing search, category, price filter, sort, or pagination
- [x] Display product weather/temperature rating badges on product cards and product detail pages when set, degrading cleanly when a product has no weather metadata

## v5

### Slice 1 — 3D Asset Pipeline, Gear Specs & Interactive Lakeside Campsite Scene
- [x] Batch-export script converting the 32 `.blend` `Product` collections in `hoshizora-camp-supply/models/` to lightweight `.glb` files in `public/models/` (preserving Principled BSDF materials and emissives for lighting gear, no baked texture bloat)
- [x] Store optional product-level 3D and pack-spec metadata (`modelUrl`, `weightGrams`, `packedVolumeMl`) on `Product` (URL-based, no file upload), seeded across all 32 demo products, editable on staff product forms, and displayed on product detail pages when set (degrading cleanly when unset)
- [x] Interactive `/campsite` 3D lakeside campsite builder built with `three` (accessible from site navigation): lakeside ground + camp table/mat zone for small gear, orbit/zoom camera, place/select/move/rotate/remove on-sale gear via both 3D pointer interaction and accessible UI controls, quick starter campsite layouts, and responsive layout at 360px and 1366px with graceful non-WebGL fallback
- [x] Campsite lighting synced with V4's active Lake Kawaguchi mood/time machine (`clear-day`, `rain`, `dusk`, `starlit-night`) plus an optional in-scene Day/Night override toggle that previews real lantern, headlamp, beacon, and string-light illumination at night

### Slice 2 — Pack Capacity Meters, Local Persistence & One-Click Add to Cart
- [x] Live total pack weight (`g`/`kg`) and packed volume (`L`) meters checked against store-matched capacity presets (`Saiko 22L Daypack`, `Ridge 45L Overnight Pack`, `Kei Car Trunk`) with clear over-capacity warnings
- [x] Client-side (`localStorage`) persistence of placed campsite items across visits and reloads, cleanly flagging or pruning items that go off-sale or disappear after a 24-hour demo reset
- [x] Per-item variant selector (defaulting to the first on-sale in-stock variant for multi-variant products) and one-click "Add campsite to cart" that adds available items to the active cart (visitor browser cart or customer account cart), enforces available stock caps, skips out-of-stock/off-sale items with a clear partial-add summary, and hides/blocks cart actions for staff accounts
