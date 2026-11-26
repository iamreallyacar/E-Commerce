# Tasks

## STATUS

Current layer: architecture. The draft is written; the spikes, check, review and gate are still to do.

| Layer | Gate passed |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26, passed again 2026-11-26 after SYS-39 moved the reset to the first use after 04:00 |
| Architecture | not yet |

## MILESTONES

Written once the architecture passes its gate.

## HANDOVER

2026-11-26: the architecture draft is in [ARCHITECTURE.md](ARCHITECTURE.md) on the architecture branch. The stack was chosen in chat: Next.js full-stack. Hosting first went to the owner's home Proxmox server through Tailscale Funnel, then moved in chat to Vercel's free Hobby plan with the database on Neon's free plan, so that the public demo doesn't reach into the owner's home network. With no timers on Vercel, the demo reset and the end of holds run at the first request after they are due (see Hosting in DESIGN). Every TO SORT note has been placed, and the old data model table was dropped because data fields belong to module design; it is still in git history for the MODULES files.

The move to request-time work changed SYS-39 so the reset happens at the first use of the store after 04:00, and the system design gate passed again on 2026-11-26.

The next session runs the two spikes listed in Spikes in DESIGN in [ARCHITECTURE.md](ARCHITECTURE.md#spikes), which ask the questions each must answer. The owner asked to finish setting up Vercel and Neon before any spike runs, so that one thing is done at a time:

- Vercel and Neon, first: the owner is making free accounts on both, with a Neon project at the smallest size. Then the next session writes a tiny throwaway Next.js app for the owner to deploy there, and runs the Vercel and Neon spike.
- Stripe, second: ready, nothing left for the owner to set up. The account is a Stripe sandbox (test mode only) named Hoshizora Camp Supply, and its test secret key is saved as STRIPE_SECRET_KEY in ~/spikes/stripe/.env, outside the repo. The Stripe CLI v1.55.15 is installed from Stripe's GitHub release in /usr/local/bin and logged in to that sandbox; it forwards notices to this computer and prints the webhook signing secret. The publishable key isn't needed, and live payments and the Stripe profile were skipped on purpose. The spike script goes in ~/spikes/stripe/, and one step needs the owner to type a test card on Stripe's payment page in a browser.

Once both spikes are recorded and their throwaway code deleted, run the architecture check, have a subagent review it against SYSTEM.md, fix what it finds, and present the gate.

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
| Run the Stripe Checkout spike and record the result | to do, ready, runs after the Vercel and Neon spike |
| Run the Vercel and Neon spike and record the result | to do, waiting on the owner's Vercel and Neon accounts |
| Run the architecture check and fix what fails | to do |
| Subagent review of the architecture, findings fixed | to do |
| Architecture approval gate | to do |
