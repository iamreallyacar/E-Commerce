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

## License

[MIT](LICENSE)
