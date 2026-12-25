# AGENTS.md

## Project
- **What:** Full-stack online store for Hoshizora Camp Supply built with TypeScript, Next.js, React, Prisma, PostgreSQL, and Stripe (test mode).
- **Play:** `./play`
- **Verify:** `./verify`
- **Diagrams:** `./generate_diagrams.py`
- **X-Ray:** `./xray`
- **Layout:** `src/` (`app/`, `accounts/`, `catalogue/`, `cart/`, `orders/`, `payments/`, `stock/`, `demo/`, `environment/`, `pages-support/`), `prisma/` (schema & migrations), `tests/` (`integration/`, `system/`, `acceptance/`, `support/`), `REQUIREMENTS.md` (spec + Non-Goals), `DIAGRAMS/architecture.md` (generated diagrams).

## Engineering Rules
- **Challenge the premise:** Before non-trivial work, challenge the premise first: if it looks flawed or unnecessary, push back and discuss it before proposing solutions.
- **Simpler path:** Once the premise holds, check for a simpler or better option before committing to the proposed approach.
- **Scope:** Implement only what `REQUIREMENTS.md` specifies, respecting its Non-Goals.
- **Verification:** Test only observable behavior and invariants (black-box); any compliant implementation must pass the same tests. Whenever a slice touches timers, state machines, or concurrency/networking, add a deterministic-seed fuzz/chaos test exercising those invariants.
- **Test integrity:** Keep all existing passing tests intact (never weaken, skip, or delete them to make code pass). If an existing test looks wrong, stop and escalate.
- **Root-cause fixes:** Reproduce bugs first, then fix the root cause; if it sits outside current scope or design, stop and escalate.
- **Done gate:** Run the `Verify` command above and report actual output confirming exit `0` before declaring work done. If a missing tool or environment blocks verification, report `BLOCKED`, never `PASS`.

## Slice Workflow
- **Specified slices only:** Build only the slice(s) I specify. Track completed items with `- [ ]` / `- [x]` in `REQUIREMENTS.md`, checking off `[x]` only when an item is completely done.
- **Commit gates:** When I approve updated `REQUIREMENTS.md`, commit and stop. When I approve playtested slice(s), run the `Diagrams` command above, commit, and stop.
