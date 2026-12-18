# Requirements

## Goal

Build an online store for **Hoshizora Camp Supply**, a fictional small camping shop near the Fuji Five Lakes in Japan. Customers can browse products, pay for an order using Stripe test payments, and track their orders from a phone or computer. Staff can manage products, categories, and orders, and see a shop overview with sales and low stock. A live demo lets anyone try the store as a customer or staff member.

## Non-Goals

- Real payments or handling real money (test payments only)
- Checking out without an account
- Shipping outside Japan, choosing a delivery date/time, sending an order to someone other than the customer, or changing an order's address after placement
- Saved payment cards, shipping charges, tax, receipts, invoices, parcel tracking numbers
- Sales reports by date range, ordering restocks from suppliers
- Confirmation emails, email verification, changing account email/password, password reset by email, OAuth/social login, remembered devices
- More than one saved shipping address
- Cancelling paid orders, refunds, or customers cancelling their own orders
- Uploading product pictures (link by web address instead) or permanently deleting products (take off sale instead)
- Creating staff accounts in the store, staff managing customer accounts, or customers deleting their own account
- Searching product descriptions, nested categories, multi-category products, reviews/ratings, wishlists, discount codes/coupons, product variants, multiple currencies/languages, recommendations, or multi-vendor features

## Users & Definitions

- **Visitor:** Anyone using the store without being logged in.
- **Customer:** Someone with a customer account who buys products and tracks orders.
- **Staff member:** Someone with a staff account who manages products, categories, and orders.
- **Stock:** Units of a product the shop has and hasn't sold yet.
- **Available:** Stock minus units currently held for customers who are paying.
- **Low stock:** 5 or fewer in stock (counting units held for paying customers).
- **Prices:** Whole Japanese yen (e.g. `¥2,400`), minimum `¥50`.
- **Shipping address:** 7-digit Japan postcode (`401-0301`), prefecture (47 Japanese prefectures), city, street address (all required), plus optional building/room.
- **On sale:** Visible to customers; staff can take products off sale and put them back.

## Walking Skeleton (Delivered)

- [x] Product list and product page displaying starting product, price in yen, and availability
- [x] Demo customer login with session cookie
- [x] Add product to cart and view cart
- [x] Enter Japanese shipping address, review order, and pay with Stripe test card on Stripe Checkout
- [x] Receive Stripe webhook notice and display order confirmation as "Paid"
- [x] Refuse live-mode Stripe keys at build/start and enforce HTTPS on live demo

## Accounts

- [x] Register a customer account (name, unique case-insensitive email, password >= 8 chars, validation errors)
- [x] Log in (case-insensitive email, generic error on wrong email/password, 7-day session persistence) and log out
- [x] Require login for profile and order history
- [x] Password safety: never display passwords in staff tools; 15-minute lockout after 10 wrong attempts per email+connection (same behavior for non-existent emails)
- [x] Staff accounts: only staff can open staff tools; staff cannot shop (no cart/checkout/profile, visitor cart emptied on staff login); no UI to create/promote staff
- [x] Customer profile: view and edit name and optional saved shipping address with validation

## Catalogue

- [x] Browse products on sale 20 per page; hide off-sale products (old product URL says no longer available); mark 0-available products as out of stock
- [x] Case-insensitive product name search with empty-state message
- [x] Filter by category and price range, sort by newest (default), price low-to-high, or price high-to-low, preserving filters/sort across pages
- [x] Product page shows all pictures (or "no picture available" note), description, price, stock status, and disables add-to-cart when out of stock
- [x] Category list and per-category product view

## Cart

- [x] Add, merge duplicate lines, update quantity (positive integers only), and remove items
- [x] Enforce available stock limits on add, cart view, and checkout start (including off-sale products and last-unit race at payment start)
- [x] Show current store prices and subtotal; lock prices once paying starts; ignore client-tampered prices
- [x] Persist cart across visits (account cart across devices, visitor cart in browser); merge visitor cart into account cart on login; clear browser cart on logout

## Checkout & Orders

- [x] Require login and non-empty cart to check out (redirect to login/register and continue with merged cart)
- [x] Pre-fill checkout address from saved profile address without overwriting saved profile on one-off edits; validate postcode and Japanese prefecture
- [x] Review step showing items, quantities, prices, total (no shipping/tax), and address; allow going back to edit
- [x] Test payments only: declined test card keeps cart and shows failure; non-test card refused; unreachable payment service holds no stock and keeps cart
- [x] Stock holds: hold units for 30 minutes on Pay; cancel unpaid order and release holds after 30 minutes (unless payment already completed at minute 29); cancel prior pending order when starting a new payment
- [x] Confirmation page shows "payment being confirmed" before webhook arrives and "paid" once accepted
- [x] Customer order history (newest first, paid/shipped/delivered only, hides pending/cancelled, snapshots product name/price/address, blocks viewing others' orders)
- [x] Order status transitions: staff can only move `paid -> shipped -> delivered` one step at a time

## Staff Tools

- [x] Manage products: add, edit (refuse stock below held count, min price ¥50, validation), take off sale / put back on sale
- [x] Manage categories: add (case-insensitive unique), rename, delete (refuse if any products belong to it, including off-sale)
- [x] Manage orders: list all orders newest first, filter by status, view full order + customer details, advance status
- [x] Staff overview: total revenue and order count (paid/shipped/delivered only) and low-stock list (on-sale products with <= 5 in stock)

## Quality & Live Demo

- [x] Clear inline validation errors without losing user input
- [x] Responsive layout at 360px (phone) and 1366px (laptop) with no horizontal scrolling
- [x] Full demo seed (>= 30 products in >= 5 categories, >= 2 low stock, >= 1 out of stock, demo customer & staff accounts)
- [x] Automatic 24-hour demo reset (restores starting data, clears new accounts/sessions/pending orders, preserves visitor browser cart and marks removed products unavailable)
