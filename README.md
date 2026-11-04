# Mock E-Commerce App

A full-stack e-commerce web application built as a portfolio project.

## Purpose

This project shows I can design, build, test and deploy a complete production-style web application from start to finish. It is not a real store. Payments run in test mode and the product catalogue is seed data. Every part a real shop needs is still built properly: authentication, a product catalogue, a cart, checkout, order management and an admin back office.

The goals are to:

- **Show full-stack skills**: a typed frontend, a REST API, a relational database, and authentication with role-based access.
- **Practise real-world concerns**: input validation, error handling, security basics, testing, CI and deployment.
- **Have something live to point to**: a deployed demo with seeded data and demo accounts that a recruiter can click through in a few minutes.

## Scope

The scope is deliberately small. It covers enough to make the app a *complete* store, where a customer can go from browsing to a paid order and an admin can fulfil it, and nothing more. Anything outside this list is a stretch goal.

### In scope (MVP)

#### 1. Accounts & authentication
- Register, log in and log out with email and password (passwords hashed).
- Session or JWT-based authentication, with protected routes on both client and server.
- Two roles: **customer** and **admin**.
- A basic profile page where customers can view and edit their name and shipping address.

#### 2. Product catalogue
- A product list page with pagination.
- Search by name, filter by category and price range, and sort by price or newest.
- A product detail page with images, description, price and stock status.
- Categories (one level deep is enough).

#### 3. Shopping cart
- Add, update the quantity of, and remove items.
- The cart persists for logged-in users (stored on the server). Guests use local storage, and the guest cart merges into the account cart on login.
- Subtotal is calculated on the server. The client is never trusted for prices.
- Stock is checked, so a customer cannot add more items than are available.

#### 4. Checkout & payments
- A checkout flow: shipping address, then order review, then payment.
- Payment through **Stripe in test mode** (Checkout or Payment Intents), confirmed by a webhook.
- An order is created as `pending` and moves to `paid` only after the webhook confirms payment.
- Stock goes down when an order is paid.
- An order confirmation page, with an optional confirmation email.

#### 5. Orders
- Customers can see their order history and the details of each order.
- Order statuses: `pending` → `paid` → `shipped` → `delivered`, with `cancelled` also possible.

#### 6. Admin dashboard
- Create, edit and delete products and categories, including image upload or image URLs.
- See all orders, filter them by status, and update an order's status.
- Simple overview stats: total revenue, number of orders and low-stock products.

#### 7. Quality & engineering
- Input validation on every API endpoint, with consistent error responses.
- Basic security: password hashing, rate limiting on authentication routes, a CORS configuration, and secrets kept in environment variables.
- **Tests**: unit tests for core business logic (cart totals, stock checks, order state changes) and a few end-to-end tests for the main flows (sign up → add to cart → checkout).
- **CI**: lint, type-check and tests run on every push or pull request (GitHub Actions).
- **Deployment**: a live demo with a hosted database, seed data and demo accounts listed below.
- A responsive UI that works on mobile and desktop.

### Out of scope (stretch goals)

These are left out on purpose so the project can actually be finished. Any of them can be added later:

- Product reviews and ratings
- Wishlists
- Discount codes and coupons
- Product variants (size and colour)
- Real shipping-rate or tax calculation
- Multiple currencies or languages
- OAuth or social login, and password reset by email
- Recommendations and "related products"
- Multi-vendor or marketplace features
- Real (live-mode) payments

## Core user flows

**Customer:** browse or search → view product → add to cart → log in or register → enter shipping → pay (Stripe test card `4242 4242 4242 4242`) → see confirmation → view order in history.

**Admin:** log in → add or edit a product → see the new paid order → mark it as shipped.

## Data model (overview)

| Entity      | Key fields                                                             |
|-------------|------------------------------------------------------------------------|
| User        | id, name, email, passwordHash, role, address                           |
| Category    | id, name, slug                                                         |
| Product     | id, name, slug, description, price, stock, images, categoryId          |
| Cart        | id, userId                                                             |
| CartItem    | id, cartId, productId, quantity                                        |
| Order       | id, userId, status, total, shippingAddress, paymentId, createdAt       |
| OrderItem   | id, orderId, productId, quantity, unitPrice *(copied at purchase time)* |

## Tech stack

_To be decided._ Fill this in once the stack is chosen, for example:

- **Frontend:** React / Next.js with TypeScript, Tailwind CSS
- **Backend:** Node.js (Express / Next.js API routes) with TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Payments:** Stripe (test mode)
- **Testing:** Vitest / Jest, Playwright
- **CI/CD & hosting:** GitHub Actions, Vercel / Render / Railway

## Getting started

_Setup instructions will go here once the project is scaffolded (install, environment variables, database migration and seed, run the app)._

## Live demo

_Link and demo accounts will go here once the app is deployed._

| Role     | Email                | Password |
|----------|----------------------|----------|
| Customer | _tbd_                | _tbd_    |
| Admin    | _tbd_                | _tbd_    |

## License

[MIT](LICENSE)
