# Tasks

## STATUS

Current layer: planning the milestones. The top three layers have passed their gates.

| Layer | Gate passed |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26, passed again 2026-11-26 after SYS-39 moved the reset to the first use after 04:00, and again 2026-11-26 after SYS-45 covered the confirmation while Stripe is down |
| Architecture | 2026-11-26 |

## MILESTONES

Written once the architecture passes its gate.

## HANDOVER

2026-11-26: the requirements, system design and architecture layers have all passed their gates, and the architecture branch is merged into main. The next session writes MILESTONES in this file, as MILESTONES in WORKFLOW in [CLAUDE.md](CLAUDE.md) describes, with the walking skeleton first.

Hosting is Vercel's free Hobby plan with the database on Neon's free plan, both in Singapore (see Hosting in DESIGN in [ARCHITECTURE.md](ARCHITECTURE.md#hosting)). The owner has accounts on both and no projects yet; the walking skeleton creates the real ones, and the owner deletes or creates projects on the websites when the Vercel CLI asks for a person's approval. Installing Prisma 7 with npm 11 needs `npm install-scripts approve @prisma/engines prisma`, which DEVELOPER SETUP in GUIDE.md will need to say.

The Stripe account is a sandbox (test mode only) named Hoshizora Camp Supply and set to Japan. Its test secret key is kept as STRIPE_SECRET_KEY in ~/spikes/stripe/.env, outside the repo, for the walking skeleton. The Stripe CLI v1.55.15 is in /usr/local/bin and logged in to that sandbox; it forwards notices to this computer and prints the webhook signing secret.

When the walking skeleton is planned, it sets up VERIFICATION TOOLS in [CLAUDE.md](CLAUDE.md) and TESTING.md, with lint, type-check and every test level run in GitHub Actions on every push and pull request.

## TASK LIST

| Task | Status |
| --- | --- |
| Draft the requirements layer | done |
| Settle the open decisions | done |
| Run the requirements check and fix what fails | done |
| First subagent review of the requirements, findings fixed | done |
| Subagent review of the requirements for the gate, findings fixed and rechecked | done |
| Requirements approval gate | passed 2026-11-26 |
| Draft the system design layer in SYSTEM.md, sorting TO SORT | done |
| Settle the open decisions | done |
| Go back up: lowest price ¥50 in REQ-26.3 and REQ-30.2, requirements gate passed again | passed 2026-11-26 |
| Go back up: clashes found by the system design review, requirements gate passed again | passed 2026-11-26 |
| Run the system design check and fix what fails | done |
| Subagent review of the system design, findings fixed | done, two rounds |
| System design approval gate | passed 2026-11-26 |
| Choose the stack and hosting | done |
| Write the architecture layer in ARCHITECTURE.md, starting from TO SORT | done |
| Move hosting to Vercel and Neon, two subagent reviews against SYSTEM.md and REQUIREMENTS, findings fixed | done |
| Go back up: SYS-39 reset at the first use after 04:00, system design gate passed again | passed 2026-11-26 |
| Run the Stripe Checkout spike and record the result | done |
| Run the Vercel and Neon spike and record the result | done |
| Go back up: SYS-45 confirmation while Stripe is down and SYS-5 lockout across the reset, system design gate passed again | passed 2026-11-26 |
| Run the architecture check and fix what fails | done |
| Subagent review of the architecture, findings fixed | done, two rounds |
| Architecture approval gate | passed 2026-11-26 |
| Write MILESTONES, starting with the walking skeleton | to do |
