# Tasks

## STATUS

Current layer: architecture. The draft is written and both spikes have run; the check, review and gate are still to do.

| Layer | Gate passed |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26, passed again 2026-11-26 after SYS-39 moved the reset to the first use after 04:00, and again 2026-11-26 after SYS-45 covered the confirmation while Stripe is down |
| Architecture | not yet |

## MILESTONES

Written once the architecture passes its gate.

## HANDOVER

2026-11-26: the architecture draft is in [ARCHITECTURE.md](ARCHITECTURE.md) on the architecture branch. The stack was chosen in chat: Next.js full-stack. Hosting first went to the owner's home Proxmox server through Tailscale Funnel, then moved in chat to Vercel's free Hobby plan with the database on Neon's free plan, so that the public demo doesn't reach into the owner's home network. With no timers on Vercel, the demo reset and the end of holds run at the first request after they are due (see Hosting in DESIGN). Every TO SORT note has been placed, and the old data model table was dropped because data fields belong to module design; it is still in git history for the MODULES files.

The move to request-time work changed SYS-39 so the reset happens at the first use of the store after 04:00, and the system design gate passed again on 2026-11-26.

Both spikes ran on 2026-11-26 and their results are in Spikes in DESIGN in [ARCHITECTURE.md](ARCHITECTURE.md#spikes). Their throwaway code is deleted, and so are the spike's Vercel and Neon projects; the walking skeleton creates the real ones. Installing Prisma 7 with npm 11 needs `npm install-scripts approve @prisma/engines prisma`, which DEVELOPER SETUP in GUIDE.md will need to say.

The Stripe account is a sandbox (test mode only) named Hoshizora Camp Supply, set to Japan during the spike. Its test secret key is kept as STRIPE_SECRET_KEY in ~/spikes/stripe/.env, outside the repo, for the walking skeleton. The Stripe CLI v1.55.15 is in /usr/local/bin and logged in to that sandbox.

The next session runs the architecture check, has a subagent review it against SYSTEM.md, fixes what it finds, and presents the gate.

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
| Architecture approval gate | to do |
