# Mock E-Commerce App

## OVERVIEW

A full-stack online store for Hoshizora Camp Supply, a made-up camping shop in Japan.

Stack: TypeScript, Next.js, PostgreSQL and Stripe in test mode, running in Docker on a home server and reached through Tailscale Funnel. The full list and the reasons are in DESIGN in [ARCHITECTURE.md](ARCHITECTURE.md#design).

## PURPOSE

Hoshizora Camp Supply is a made-up small camping shop near the Fuji Five Lakes in Japan. It sells gear for relaxed, small-group camping, such as stoves, titanium mugs, tarps, sleeping bags, lanterns and firewood. It has a small team, a few hundred products and no online store, so it can only sell to people who walk in.

This app is the online store Hoshizora Camp Supply needs. Customers can browse products, pay for an order and track it, from a phone or a computer. Staff can manage products, see how the shop is doing and what needs restocking, and ship orders.

The company is invented to give the project a realistic target. It takes its mood from laid-back camping stories, but its name, products and pictures are its own and borrow nothing from them. When a feature or design choice is unclear, ask "what would Hoshizora Camp Supply need?" The app is also a practice and portfolio project, so anyone should be able to try it live, both as a customer and as staff. It takes test payments only and never handles real money.

## SCOPE

The scope is deliberately small. It covers enough to make the app a complete store, where a customer can go from browsing to a paid order and staff can fulfil it, and nothing more. The details of each area live in [REQUIREMENTS/](REQUIREMENTS/README.md).

The app does:

- Customer accounts, and staff accounts that alone can use the staff tools
- A product catalogue with search, filters and categories
- A shopping cart for visitors and logged-in customers
- Checkout with test payments
- Order history and order status tracking
- Staff tools for products, categories and orders
- A staff overview of sales and low stock
- A live demo anyone can try

The app does not:

- Take real payments or handle real money
- Do anything listed in [REQUIREMENTS/BACKLOG.md](REQUIREMENTS/BACKLOG.md), which holds the features a reader might expect from a store but that are left out of this version

## LICENSE

[MIT](LICENSE)
