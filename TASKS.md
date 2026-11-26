# Tasks

## STATUS

Current layer: architecture. It hasn't started yet.

| Layer | Gate passed |
| --- | --- |
| Requirements | 2026-11-26, passed again 2026-11-26 after the ¥50 lowest price, and again 2026-11-26 after the clash fixes |
| System design | 2026-11-26 |
| Architecture | not yet |

## MILESTONES

Written once the architecture passes its gate.

## HANDOVER

The system design passed its gate on 2026-11-26. The next session starts the architecture layer on its own branch, once system-design is merged into main: write ARCHITECTURE.md from SYSTEM.md, and sort or drop every note in its TO SORT section, including the Stripe spike. The requirements passed their gate on 2026-11-26. The system design draft is on the system-design branch. Its open decisions were settled on 2026-11-26. One of them went back up: the lowest product price is now ¥50, the least Stripe takes in yen, changing REQ-26.3 and REQ-30.2, and added REQ-26.8. The requirements gate passed again on 2026-11-26. The system design review then found clashes between requirements (lockout per device, visitor carts against the demo reset, a payment completed just before the hold ends, and others). They were fixed, check point 4 in CLAUDE.md gained a method for finding clashes, and the requirements gate passed a third time on 2026-11-26. The notes from TO SORT that belong to the architecture now wait in TO SORT in [ARCHITECTURE.md](ARCHITECTURE.md).

2026-11-26: README, REQUIREMENTS/ and SYSTEM.md were rewritten for layer 1 of WORKFLOW. Notes that don't belong in the requirements wait in TO SORT in [SYSTEM.md](SYSTEM.md). The data model table in [ARCHITECTURE.md](ARCHITECTURE.md) is left as it is until the architecture layer.

Later the same day the shop changed from Juniper Goods, a UK-style home shop, to Hoshizora Camp Supply, a camping shop in Japan. All proposed decisions were then accepted. Their answers live in the requirements themselves. The gate review then added a few more choices (page size, screen sizes, postcode format, orders sent to the account name, and others); they are listed in the gate summary and are part of what the gate approves.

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
| Write the architecture layer in ARCHITECTURE.md, starting from TO SORT | to do |
