# Tasks

## STATUS

Current layer: architecture. The draft is written; the spikes, check, review and gate are still to do.

| Layer | Gate passed |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26 |
| Architecture | not yet |

## MILESTONES

Written once the architecture passes its gate.

## HANDOVER

2026-11-26: the architecture draft is in [ARCHITECTURE.md](ARCHITECTURE.md) on the architecture branch. The stack and hosting were chosen in chat: Next.js full-stack, and the owner's home Proxmox server reached through Tailscale Funnel, because it costs nothing and keeps the timers inside the app. Every TO SORT note has been placed, and the old data model table was dropped because data fields belong to module design; it is still in git history for the MODULES files.

The next session runs the two spikes listed in Spikes in DESIGN in [ARCHITECTURE.md](ARCHITECTURE.md#spikes), which ask the questions each must answer. The owner is preparing:

- Stripe: a Stripe account in test mode, with its test secret key (sk_test_…) saved as STRIPE_SECRET_KEY in ~/spikes/stripe/.env, outside the repo. The spike script is written next session; one step needs the owner to type a test card on Stripe's payment page in a browser.
- Tailscale Funnel: a virtual machine on the Proxmox server with Docker and Tailscale, unless the owner asks for setup steps. The next session writes a tiny test server and a compose file for the owner to run there.

If the Funnel spike shows that http:// gets no answer instead of being sent to https://, SYS-53 can't be met as written and needs going back up to the system design. Once both spikes are recorded and their throwaway code deleted, run the architecture check, have a subagent review it against SYSTEM.md, fix what it finds, and present the gate.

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
| Run the Stripe Checkout spike and record the result | to do, waiting on the owner's Stripe test key |
| Run the Tailscale Funnel spike and record the result | to do, waiting on the owner's VM |
| Run the architecture check and fix what fails | to do |
| Subagent review of the architecture, findings fixed | to do |
| Architecture approval gate | to do |
