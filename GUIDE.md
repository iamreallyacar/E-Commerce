# Guide

## USER SETUP

You can try the store on the live demo below with no setup, or run your own copy locally.

### Live demo

The live demo is at https://e-commerce-nine-rho-67.vercel.app. Log in with the demo accounts below. To pay in the demo, use the test card 4242 4242 4242 4242 with any future expiry date and any three-digit security code. To see a failed payment, use the declined test card 4000 0000 0000 0002.

| Role     | Email | Password |
|----------|-------|----------|
| Customer | customer@demo.hoshizora.example | lakeside-demo-1 |
| Staff    | Added in milestone 2 | |

### Running locally

Needs Node.js 24, npm 11, Docker with Compose, and a Stripe test-mode sandbox.

1. Clone the repository and open its folder.
2. Install the packages: `npm install`, then `npm install-scripts approve @prisma/engines prisma`, since npm 11 runs no package's install scripts until they are approved, and Prisma's set up its engines.
3. Copy `.env.example` to `.env` and fill in STRIPE_SECRET_KEY with the Stripe sandbox's test secret key and STRIPE_WEBHOOK_SECRET with a `whsec_` signing secret (from `stripe listen --print-secret` when forwarding notices locally, or a registered Stripe webhook endpoint). Each setting, including PUBLIC_ADDRESS, is explained in `.env.example`. The store won't start with a missing or wrong setting, and names it.
4. Start the local database: `docker compose up -d --wait`.
5. Set up the database: `npm run setup` migrates the database DATABASE_URL names, or DIRECT_DATABASE_URL when it is set, and puts the starting data back, then prints "The store is set up." Running it again puts the starting data back again.
6. Build and start the store: `npm run build`, then `npm run start`, and open http://localhost:3000. `npm run build` migrates the database DATABASE_URL names, or DIRECT_DATABASE_URL when it is set, as a deploy does.

## DEVELOPER SETUP

On top of USER SETUP, development and running tests need the Stripe CLI.

1. The database in `compose.yaml` also creates separate `hcs_test` and `hcs_system` databases the first time it starts (`docker/create-test-database.sql`), for integration and system tests.
2. Run `stripe listen --print-secret` to get the STRIPE_WEBHOOK_SECRET for `.env` (the dev server checks `.env` on start, like `npm run start`), and forward local Stripe payment notices with `stripe listen --events checkout.session.completed --forward-to http://localhost:3000/api/stripe/notices` when paying locally.
3. Install the test browsers: `npx playwright install chromium firefox`. WebKit and Edge run only in CI (see [TESTING.md](TESTING.md)).
4. Start the development server: `npm run dev`, then open http://localhost:3000.
5. To set up the live demo's database, put the live demo's settings in `.env.live`, which git ignores, and run `node --env-file=.env.live "$(command -v npm)" run setup`. Node reads the file because a shell's `source` would cut Neon's addresses at their `&`, and setup would then fall back to `.env` and reset the local database instead. Run it again whenever PUBLIC_ADDRESS changes, since the starting pictures' addresses are built from it.

The commands that check the project, and what CI runs, are in VERIFICATION TOOLS in [AGENTS.md](AGENTS.md). CI on GitHub needs the Stripe sandbox's test secret key as the repository secret STRIPE_SECRET_KEY, under Settings, Secrets and variables, Actions.
