# AGENTS

## GUIDELINES

- Purpose check: Before starting a task, check it against the project's purpose as described in its README. If the task conflicts with that purpose or doesn't move the project toward it, stop, explain why, and wait for my answer, even if I asked for the task directly.
- Simple, maintainable design: Prefer the simplest solution that stays easy to change later. If a request or approach risks technical debt or hard-to-maintain code, stop before implementing, explain the risk, propose a cleaner alternative, and wait for my answer.
- Resolve ambiguity: If instructions or docs relevant to the task contradict each other or leave a gap that blocks the work, investigate, explain the issue, propose options, and wait for my answer. For minor or easily reversible gaps, make a reasonable assumption and note it instead.
- When to stop: The three checks above apply to work that would be costly to redo. For small, easily reversible changes, skip the stop, go ahead, and mention any concern in your summary. The approval points in [.agents/rules/workflow.md](.agents/rules/workflow.md) always stop, whatever the size of the change.
- Small, safe tasks: Decompose work into small, independently verifiable tasks. Each task should be small enough to review in a few minutes and end in a working, tested state.
- Commits: Commit each task as soon as it ends in a working state, one logical change per commit following COMMIT MESSAGE STYLE, instead of saving work up to split later. Record each approval in STATUS in its own commit. Work on one branch per top layer or milestone. Once its approval point in [.agents/rules/workflow.md](.agents/rules/workflow.md) passes and the approval is recorded, merge the branch into main straight away, since that approval covers the merge. Never push without my approval, and never merge at any other time without it.
- Tests first: For new behavior and bug fixes, write tests that define the expected behavior as a contract before implementing. Confirm they fail, then write code until they pass. For refactors, make sure tests covering the affected behavior exist and pass before and after the change. Docs, config, and trivial changes need no new tests. [.agents/rules/workflow.md](.agents/rules/workflow.md) says which test level is written when.
- Test changes: Never edit tests to make the implementation pass. If a test seems wrong or the requirement has changed, stop and tell me instead of changing it. Once I agree, change it through Going back up in [.agents/rules/workflow.md](.agents/rules/workflow.md).
- Meaningful tests: Only write tests that would fail if real behavior broke. Test observable behavior and meaningful edge cases, not implementation details or trivial code. Use mocks only for slow or external dependencies, and never write tests that only check what a mock returns. A few tests that catch real bugs beat many that don't.
- Subagents: Use subagents for self-contained parts of a task, to keep the main context clean, and for an unbiased review once a task is done. Always pass model: "flash" explicitly, unless I name a different model for that task.
- Long waits, who does what: Subagents must not wait on slow work (bulk downloads, long builds, rate-limited services), since every poll costs a full turn. A subagent or the main agent writes the script, the main agent runs it in the background and waits for the notification, and a subagent processes the results.
- Long waits, how scripts behave: Scripts log everything to a file, print only a short summary, and pause when rate limited. Only one script runs against a given service at a time.

## CODE STYLE

- Precedence: The guidelines above take priority over these rules when they pull in different directions. In an existing codebase, follow its established conventions where they differ from these rules; apply these rules to new code, and don't change existing code to match them unless that's the task. If existing code breaks the error rule below, mention it rather than fixing it unasked.
- Naming: Give functions and variables specific names that can't be confused with each other.
- Comments: Comments explain why, not what. Don't add comments that restate the code, and don't remove existing comments unless they're wrong.
- Structure: Each file and function does one job at one level of detail. Split code out when it is its own concept or is actually reused, not in anticipation, even when that might make later changes easier; a few clear inline lines beat a helper used once.
- Errors: Never swallow errors or replace missing values with silent defaults. Handle an error only when there is a real recovery, such as a retry or a documented fallback, and log it when you do; otherwise let it propagate with enough context to diagnose it.
- Typing: Use the strictest type settings the project already has, and start new projects strict. Don't tighten an existing project's type config unless that's the task. Annotate function signatures and public interfaces, and avoid escape hatches such as any, untyped casts, or ignore directives unless a comment explains why they are needed.
- Config: Read values that differ between environments or deployments from config instead of hardcoding them; use named constants for other fixed values. A config value may have a default only if the default is documented. Never put secrets in code or tracked files. Document each new config variable where the project documents its config, or in a .env.example if there's no such place.

## DOCUMENTATION STYLE

- Scope: These rules apply to every markdown file. They don't apply to chat replies, which follow the response style below. In an existing project, follow its established markdown conventions where they differ from these rules.
- Structure: The first heading is the document's title. Put a blank line before and after every heading except the first, and before and after every list.
- Elements: Use only headings, plain text, bullet points, numbered lists, tables, links, and code blocks. No bold, italics, underline, or strikethrough.
- Lists: Merge list items that cover the same subject and apply in the same situation.
- Single source of truth: Each piece of information lives in exactly one place. Elsewhere, link or refer to it instead of restating it, and when it changes, update only that place.

## COMMIT MESSAGE STYLE

- Precedence: If the repository already uses a different commit message format, follow it.
- Summary line: Start with a summary of about 50 characters or less, written as a command ("Add retry to payment client"), with no period at the end.
- Body: After a blank line, explain why the change was made and anything surprising about it, such as trade-offs or side effects. Don't restate what the diff already shows. If the reason isn't known, keep the body short or leave it out rather than guessing.
- One change per commit: Each commit covers one logical change. If the summary needs "and", split it into separate commits.
- Subagent handoff: When a subagent writes the message, pass it the reason for the change along with the diff, since it can't work out the reason from the code.

## RESPONSE STYLE

- Language: Write responses in easy-to-understand, high-school-level language where possible.

## VERIFICATION TOOLS

- Lint: `npm run lint` (ESLint with Next.js's rules and typescript-eslint's strict type-checked rules).
- Type-check: `npm run typecheck`.
- Build: `npm run build`.
- Unit tests: `npm run test:unit`.
- Integration tests: `npm run test:integration`, with the local database running.
- System tests: `npm run test:system`.
- Acceptance tests: `npm run test:acceptance`.
- Trace check: `npm run trace`, which prints the coverage table and ends with exit code 1 when it finds a problem.
- CI: `.github/workflows/ci.yml` runs every command above on every push and pull request, with the Stripe sandbox's test key in the repository secret STRIPE_SECRET_KEY.
- How each test level is written, and which browsers run where, is in [TESTING.md](TESTING.md).

## DIRECTORY

- `AGENTS.md`: rules for agents working in the project
    - GUIDELINES
    - CODE STYLE
    - DOCUMENTATION STYLE
    - COMMIT MESSAGE STYLE
    - RESPONSE STYLE
    - VERIFICATION TOOLS: the commands that build, lint, and type-check the project, run each test level, and run the trace check, and what CI runs
    - DIRECTORY
- `.agents/rules/workflow.md`: the V-model layers, what belongs in each, how each is checked and reviewed, and the milestone loop
- `README.md`: what the project is and why it exists; the first heading is the project name
    - OVERVIEW: a short description and the stack
    - PURPOSE: the problem the project solves, used for the purpose check in GUIDELINES and traced to by every requirement
    - SCOPE: a high-level list of what the project does and does not do; details live in `REQUIREMENTS/`
- `GUIDE.md`: how to get the project running
    - USER SETUP: steps to clone, install, and start using the project
    - DEVELOPER SETUP: extra steps needed for development, on top of user setup
- `REQUIREMENTS/`: requirements layer; what the current version must do for its users, one file per feature or area, each requirement with an ID, a statement, and acceptance criteria with their own IDs
    - `REQUIREMENTS/README.md`: who the users are, the words the requirements use, and an index of the requirement files with one line on what each covers
    - `REQUIREMENTS/BACKLOG.md`: ideas and work not in the current version and not yet planned as tasks
- `SYSTEM.md`: system design layer; what the system does seen from the outside, every item with a SYS ID and the REQ IDs it serves
    - BEHAVIOR: what the system does in response to each input
    - EXTERNAL INTERFACES: the people, services, files, and hardware the system touches, and what happens when they fail
    - QUALITY TARGETS: measurable limits such as speed, size, and uptime
    - CONSTRAINTS: outside rules the system must follow, each with its reason
- `ARCHITECTURE.md`: architecture layer; how the system is split into components and why
    - STRUCTURE: a mermaid diagram and description of the components and their connections, each connection with its CON ID
    - DESIGN: technology choices, design decisions, spike results, and the rules that follow from them
    - DATA FLOW: a mermaid diagram of how data moves when the project runs, and a step-by-step walkthrough for each SYS item that crosses more than one component
    - COMPONENTS: one short section per component naming its responsibility, the SYS IDs it implements, the data and decisions it owns, its connections, and a link to its file in `MODULES/`
    - EXTENDING: where to add new components
- `MODULES/`: module design layer; one file per component describing its modules, public functions and types, the schemas of the data it owns, behavior, edge cases, errors, and planned unit tests; updated in the same task as the code it describes
- `TASKS.md`: current progress; read at the start of each session and update before it ends
    - STATUS: the current layer or milestone, and the date each top layer passed its approval gate and each milestone was approved
    - MILESTONES: the milestones for the current version, in order, each with the SYS IDs it delivers and the components it touches
    - HANDOVER: where the last session stopped and what the next session needs to know
    - TASK LIST: planned tasks and their status
- `TESTING.md`: how each test level from [.agents/rules/workflow.md](.agents/rules/workflow.md) is written and run: tools, where each level's tests live, how tests are named with the item they check, fixtures and helpers, known gaps, and pitfalls when writing tests

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
