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
- **Black-box verification:** Test exclusively through public boundaries (UI, HTTP/SSE/CLI, or a declared public domain contract), asserting observable behavior and domain invariants so any compliant implementation passes. Place tests outside internal source trees and test public contracts rather than private helpers or sub-components. When a slice touches timers, state machines, or concurrency/networking, add a deterministic-seed fuzz/chaos test exercising those invariants.
- **Test integrity:** Keep existing passing tests intact; escalate if one looks wrong. Remove legacy white-box tests only in a dedicated test-cleanup session after passing public-boundary tests cover the same requirements.
- **Root-cause fixes:** Reproduce bugs first with a failing black-box test, then fix the root cause; escalate if it sits outside current scope or design.
- **Tight loop & Done gate:** Iterate with targeted checks and tests while coding or fixing; run the full `Verify` command once at the end and report actual output confirming exit `0`. Report `BLOCKED` (never `PASS`) if a missing tool or environment prevents verification.

## Slice Workflow
- **Specified slices only:** Build only the slice(s) I specify from `REQUIREMENTS.md` (`Active Version`), checking off `[x]` only when completely done.
- **Commit gates:** Commit and stop after I approve updated `REQUIREMENTS.md`. After I approve playtested slice(s), run `Diagrams`, commit, and stop.
