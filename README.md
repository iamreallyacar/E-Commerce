# Hoshizora Camp Supply

A full-stack online store for **Hoshizora Camp Supply**, a fictional small camping shop near the Fuji Five Lakes in Japan.

Stack: TypeScript, Next.js, React, Prisma, PostgreSQL, and Stripe (test mode). See [REQUIREMENTS.md](REQUIREMENTS.md) for scope, Non-Goals, and acceptance criteria, and [GUIDE.md](GUIDE.md) for live demo credentials and setup details.

## Quick Start

1. Copy `.env.example` to `.env` and fill in your Stripe test keys (see [GUIDE.md](GUIDE.md)).
2. Install dependencies: `npm install`
3. Build and run locally (starts PostgreSQL via Docker Compose, sets up the DB, builds, and opens the store):

```bash
./play
```

## Verify

Run all static checks, builds, and tests:

```bash
./verify
```

## Future Milestones

- **v5 — Playable 3D Lakeside Campsite Builder:** Batch-export the 32 `.blend` product models to `.glb` for an interactive 3D lakeside campsite where shoppers place and rotate gear, toggle day/night to preview real lantern and headlamp illumination, track total pack weight and volume against pack/car capacity (`22L Daypack`, `55L Pack`, `Kei Car Trunk`), and add the entire campsite to cart in one click.
- **v6 — "Campfire Mode" Multiplayer Shopping:** Shared trip rooms powered by SSE and PostgreSQL `LISTEN/NOTIFY` where friends appear as live camper icons, add gear to a shared trip pile, claim items and pay for their own share via the existing Stripe Checkout flow, watch real-time last-unit stock contention, and try the experience solo with a one-click demo camper bot.

## License

[MIT](LICENSE)
