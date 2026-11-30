# Guide

## USER SETUP

Setup steps will go here once the project is scaffolded: install, environment variables, database migration and seed, and running the app.

### Live demo

The live demo is at https://e-commerce-nine-rho-67.vercel.app. Log in with the demo accounts below. To pay in the demo, use the test card 4242 4242 4242 4242 with any future expiry date and any three-digit security code. To see a failed payment, use the declined test card 4000 0000 0000 0002.

| Role     | Email | Password |
|----------|-------|----------|
| Customer | customer@demo.hoshizora.example | lakeside-demo-1 |
| Staff    | Added in milestone 2 | |

## DEVELOPER SETUP

Needs Node.js 24, npm 11, Docker with Compose, and the Stripe CLI for system tests.

1. Install the packages: `npm install`, then `npm install-scripts approve @prisma/engines prisma`, since npm 11 runs no package's install scripts until they are approved, and Prisma's set up its engines.
2. Copy `.env.example` to `.env` and fill in STRIPE_SECRET_KEY with the Stripe sandbox's test secret key and STRIPE_WEBHOOK_SECRET with the secret `stripe listen --print-secret` prints. Each setting, including PUBLIC_ADDRESS, is explained in that file. The store, the dev server included, won't start with a missing or wrong setting, and names it. `npm run build` migrates the database DATABASE_URL names, or DIRECT_DATABASE_URL when it is set, as a deploy does.
3. Start the local database: `docker compose up -d --wait`. It holds a development database and separate ones for integration and system tests.
4. Set up the database: `npm run setup` migrates the database DATABASE_URL names, or DIRECT_DATABASE_URL when it is set, and puts the starting data back, then prints "The store is set up." Running it again puts the starting data back again.
5. Install the test browsers: `npx playwright install chromium firefox`. WebKit and Edge run only in CI (see [TESTING.md](TESTING.md)).
6. Start the store: `npm run dev`, then open http://localhost:3000.
7. To set up the live demo's database, put the live demo's settings in .env.live, which git ignores, and run `node --env-file=.env.live "$(command -v npm)" run setup`. Node reads the file because a shell's `source` would cut Neon's addresses at their `&`, and setup would then fall back to .env and reset the local database instead. Run it again whenever PUBLIC_ADDRESS changes, since the starting pictures' addresses are built from it.

The commands that check the project, and what CI runs, are in VERIFICATION TOOLS in [AGENTS.md](AGENTS.md). CI on GitHub needs the Stripe sandbox's test secret key as the repository secret STRIPE_SECRET_KEY, under Settings, Secrets and variables, Actions.
