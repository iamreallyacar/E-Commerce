---
trigger: always_on
---

# WORKFLOW

- Overview: Work follows a V-model with five layers. The top three layers (requirements, system design, architecture) are written, checked, and approved once per version, from the top down. Module design and implementation are done one milestone at a time. At the end of each milestone, verification climbs back up through every layer. Whenever work shows that a higher layer is wrong, go back up, fix it, and work back down (see Going back up).
- Words: The system is the whole project seen as one sealed box. A component is one part of the system, as named in `ARCHITECTURE.md`. A module is a file, class, or function inside a component. Use these three words only with these meanings.
- Session start: Read STATUS in `TASKS.md` to find the current layer or milestone before doing anything else.

## LAYERS

| Layer | The one question it answers | Lives in | Checked by |
| --- | --- | --- | --- |
| Requirements | What problem do we solve, for whom, and how do we know it's solved? | `REQUIREMENTS/` | Acceptance tests |
| System design | What does the system do, seen only from the outside? | `SYSTEM.md` | System tests |
| Architecture | Which components is the system made of, what does each own, and how do they connect? | `ARCHITECTURE.md` | Integration tests |
| Module design | How does one component work inside? | `MODULES/<component>.md` | Unit tests |
| Implementation | The code that makes the tests pass | Source code | All of the above |

- Tracing: Every item links only upward, to the items it serves. Requirements trace to PURPOSE in `README.md`, system design items to requirement IDs, components and connections to system design IDs, and module designs to their component. Every test names the one item it checks: an acceptance test names a criterion ID (REQ-3.2), a system test a SYS ID, an integration test a connection ID (CON-1), and a unit test the module and behavior it checks, as listed in `MODULES/<component>.md`.
- Trace check: Coverage is checked by following the upward links, so no trace table is stored. Once it exists, the trace check script listed in VERIFICATION TOOLS in `AGENTS.md` follows them: it reports items that nothing below serves, links to IDs that don't exist, and tests that name no item or one that doesn't exist, and prints the coverage table. Until then, follow the links by hand.

## 1. REQUIREMENTS

- Contains: who the users are, what problems they have, and what they must be able to do, in words a user who can't program would use. Each requirement has an ID (REQ-1, REQ-2, and so on, unique across all files), a one-sentence statement, and acceptance criteria written as Given / When / Then with concrete values. Each criterion has its own ID made of the requirement ID and a number (REQ-3.1, REQ-3.2).
- Never contains: technology, screens, commands, endpoints, data formats, component names, or numbers the user doesn't care about. These belong to system design or architecture.
- Project needs: needs about how the project is built rather than what it does for its users, such as CI, linting, and test coverage, are not requirements. They live in VERIFICATION TOOLS in `AGENTS.md` and `TESTING.md`. A need a user can observe, such as a live demo a visitor can try, is a requirement.
- Litmus test: a user who can't program could read and confirm every requirement, and every requirement would still be true if the project were rebuilt with completely different technology.

Check before moving down. Every point must pass:

1. Every requirement serves PURPOSE in `README.md`. Anything that doesn't is moved to `REQUIREMENTS/BACKLOG.md` or removed.
2. Every requirement passes the litmus test.
3. Every requirement has at least one acceptance criterion with a concrete, observable result. Vague words such as fast, easy, simple, or user-friendly are replaced with something observable or removed.
4. No two requirements contradict each other, and none depends on an open question. To check, group the requirements by what they act on (such as the cart, stock, orders or accounts), and for each pair in a group, look for one situation where both apply and see whether they ask for different outcomes. Requirements that change things over time, such as resets, expiries and holds, are checked against every group they touch.
5. The "does not do" list in SCOPE of `README.md` covers anything a reader might assume is included.

## 2. SYSTEM DESIGN

- Contains: the system as a sealed box: what goes in, what comes out, and what can be observed in between. Each item has an ID (SYS-1, SYS-2, and so on), the REQ IDs it serves, a one-sentence statement, and a check: the exact input and the expected output or measurement. Items cover behavior, external interfaces (people, services, files, or hardware the system touches), errors a user or caller can see, quality targets with numbers (speed, size limits, uptime), and outside constraints (platform, required integrations, legal rules).
- Never contains: components, internal data structures, or how anything is worked out inside. These belong to architecture.
- Litmus test: a tester who can only use the outside of the system (its UI, CLI, API, or files) could check every item, and no item would change if the inside were completely reorganized.

Check before moving down. Every point must pass:

1. Every REQ is served by at least one SYS item, and every acceptance criterion can be met by the SYS items that serve its REQ.
2. Every SYS item names at least one REQ, or is a constraint with its reason stated. An item with neither is scope creep and is moved to `REQUIREMENTS/BACKLOG.md` or removed.
3. Every item passes the litmus test.
4. Every check has concrete inputs and an expected result or number.
5. Every external interface describes what happens when input is invalid, a dependency is unavailable, or a limit is reached.

## 3. ARCHITECTURE

- Contains: the components, each with one responsibility, the SYS IDs it implements, and the data and decisions it owns; the connections between components, each with an ID (CON-1, CON-2, and so on), the SYS IDs that use it, and what passes across it; technology choices and the reasons for them; and walkthroughs of how data moves. The sections are listed under `ARCHITECTURE.md` in DIRECTORY in `AGENTS.md`.
- Never contains: function names, signatures, algorithms, data fields and schemas, or the file layout inside a component. These belong to module design. Never adds behavior that isn't in `SYSTEM.md`; if new behavior is needed, go back up.
- Litmus test: every item names a component or a connection between components, and changing the inside of one component would not change anything written here.

Check before moving down. Every point must pass:

1. Every SYS item is implemented by at least one component, and every component lists the SYS items it implements.
2. Every piece of data and every decision has exactly one owning component.
3. For every SYS item that crosses more than one component, DATA FLOW has a step-by-step walkthrough. Each step names the component acting, the connection used, and what is passed. A step that needs a missing connection or a decision nobody owns fails the check.
4. Every connection has a contract: what is sent, what comes back, and what an error looks like.
5. There are no circular dependencies between components, unless DESIGN explains why one is needed.
6. Every risky choice (new technology, unknown performance, an unfamiliar external service) is proven with a spike: a small throwaway program kept outside the main code. Record the result in DESIGN, then delete the spike.

## REVIEWS

- Who reviews: every review in this workflow is done by a subagent that gets only the documents and code it reviews, not this conversation.
- Ratings: the reviewer rates each finding. High: the work is wrong or can't be built as written, such as a contradiction, a missing item, a broken trace, or a test that can't fail. Medium: a builder would have to guess, or the gap would cause rework later. Low: wording, style, or a nice-to-have.
- Stopping rule: fix every high and medium finding and record the low ones in HANDOVER in `TASKS.md`. Re-review only what the fixes changed, and only when a high or medium finding was fixed. The review is finished when a round finds no high or medium findings.

## APPROVAL GATES

- Each top layer ends at a gate. Run the layer's check and fix what fails. Then have a subagent review the layer against its check and the layer above it, following Reviews.
- Present the gate to me: the check results, the review findings and how they were handled, and a coverage table (each item above, and the items below that serve it), from the trace check script once it exists or built by hand before then. Stop and wait for my approval. Don't start the next layer before I approve, except when going back up, where step 5 of Going back up says how, and record the approval with its date in STATUS in `TASKS.md`.
- Passing a gate only shows the documents are complete and consistent. The walking skeleton is what shows they work.

## MILESTONES

- Planning: After architecture is approved, write MILESTONES in `TASKS.md`. Each milestone lists the SYS IDs it delivers and the components it touches, and ends with all four test levels runnable.
- Walking skeleton: Milestone 1 is always the thinnest version of the system that runs end to end through every component and every external interface while doing almost nothing. Its job is to test the top three layers against reality, so expect it to send you back up. It also adds the trace check script and a CI run of every test level and the trace check, so every later milestone is checked from its first commit.
- Slices: steps 2 to 4 are done one slice at a time, never for the whole milestone at once. A slice is one path through the milestone that ends in something that runs and can be checked, such as one page, one command, or the setup and CI, and it covers only the parts of the components that path needs. List the milestone's slices in order in TASK LIST after step 1; a slice may rely only on what earlier slices built. Finish steps 2 to 4 for one slice before starting step 2 for the next. A later slice extends the module designs an earlier one wrote.

For each milestone, in order:

1. Tests from the top down: write the acceptance tests for the acceptance criteria this milestone completes, the system tests for its SYS items, and the integration test cases for the connections it uses, whose code `TESTING.md` says when to write. Name each test with the ID it checks, and confirm the acceptance and system tests fail. Then mark each of those as expected to fail, as `TESTING.md` describes, so CI stays green while the milestone is being built and still shows anything that breaks.
2. Module design: for each component the slice touches, write or update, for only the parts the slice needs, `MODULES/<component>.md` with its modules, public functions and types with signatures, the schemas of the data the component owns, behavior including edge cases and errors, and a list of the unit tests that will check that behavior, each named by its module and behavior. Check that every public function serves a connection or SYS item assigned to the component, that the document describes only the inside of this one component, and that nothing changes another component's contract. A change to a contract means going back up. Also check every call to another component against the signature in that component's module design, or its contract in `ARCHITECTURE.md` if the signature isn't written yet, and every name used from outside the component, such as the test helpers in `tests/support`, against the file that defines it. Then break the slice's module design into tasks in TASK LIST, following Small, safe tasks in `AGENTS.md`, each naming the integration cases whose code it writes, and have the module design and tasks reviewed together, following Reviews.
3. Approval: show me the module design, the task list, the review findings and how they were handled, and wait for my approval.
4. Build: do each task following Tests first in `AGENTS.md`. A task is done when its unit tests pass and no test that passed before now fails. The task that makes a test marked expected to fail pass removes the mark in the same commit.
5. Climb: after the last task of the last slice, run unit tests, then integration tests, then system tests, then acceptance tests, each across the whole project and not only this milestone, then the trace check. Stop at the first failure and find the faulty layer as described in Going back up. If the code is wrong and the documents are right, fix the code at the lowest layer that explains the failure and run the climb again.
6. Review: have the milestone reviewed, following Reviews: every test names an item that exists, every test would fail if its behavior broke, and the documents match the code.
7. Sign-off: list the acceptance criteria that can't be automated, with steps for me to try them. Present the climb results, the review findings and how they were handled, and the coverage table, then stop and wait for my approval. The milestone is done only once I approve. Record the approval with its date in STATUS and update HANDOVER in `TASKS.md`.

## GOING BACK UP

- When: work at any layer shows that a higher layer is missing something needed, contradicts what actually happens, can't be built as written, or a test fails because the document is wrong rather than the code.
- Not when: the change is a new idea or a nice-to-have rather than a fix. Put it in `REQUIREMENTS/BACKLOG.md` unless I say otherwise.

Steps:

1. Stop the current task. Leave the code in a working state, or note in HANDOVER what is broken.
2. Find the highest layer that is wrong by asking, in order: does the user need something different (requirements), does the outside behavior have to change (system design), do the components or their connections have to change (architecture), or does only one component's inside change (module design)?
3. Follow the fix all the way down before proposing it: in that layer and each layer below, list every item the fix changes and every item that would then contradict it or fail its layer's check, then the tests that name any of these items and how each would change or be removed. Repeat with the newly listed items until a pass finds nothing new.
4. Explain the problem and present the whole list as one proposal. Stop and wait for my answer, whatever the layer.
5. Make the changes from the top down, running each changed layer's check. Each changed top layer passes its gate again, but the gates are presented together in one message once every change is made, and each approval is recorded in STATUS then; my answer in step 4 approves the plan, not the gates. Fix review findings following Reviews when the fix stays within the approved list; if a check or review needs a change outside it, show me the addition and wait for my answer before making it.
6. Go back to the milestone step where the problem appeared.

## SMALL CHANGES

- After the top layers are approved, start every bug fix or change by naming the highest layer it touches. If that is module design or implementation, follow milestone steps 2 to 6 for the affected component only, as a single slice. If it is higher, follow Going back up.
- For a bug, first write a failing test at the lowest level that reproduces it, then fix it.
