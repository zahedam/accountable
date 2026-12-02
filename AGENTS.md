# Accountable

SIDENOTE: For help with the course, read `course/for_agents/`

## Where to find things

- `docs/spec.md`: read this first. It describes the whole product as it stands today.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: coding standards to follow when writing code and tests
- `docs/STATUS.md`: what's done so far
- `docs/REVIEW.md`: what to check when reviewing code

## Changes

Each change has its own folder, `docs/changes/<branch name>/`, named after the git branch it is built on. It holds:

- `intent.md`: what the change is for and what it should achieve
- `plan.md`: how the change will be built and proved

Read only the current change's folder, the one matching the branch you're on. Other folders are history: they describe past changes and may no longer match the product, so don't read them for guidance. `docs/spec.md` is the authority on how the product works; when a change is done, update `docs/spec.md` so it describes the product with the change in it.

## Testing

- `npm test` runs every test: backend unit tests (pytest), frontend unit tests (Vitest) and end-to-end tests (Playwright, in installed Chrome). It runs all three suites even if one fails, prints a summary, and exits non-zero if any test failed.
- One suite at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.
- The tests use their own database and ports, so they never touch `data/accountable.db` and can run beside `npm run dev`.
- Only one end-to-end run at a time: two runs share the test ports and database and break each other, so a second run stops at once with "Another end-to-end test run is already using ports 8100 and 5180".
- Run `npm test` before calling a change done, and fix failures at their root cause rather than weakening a test.

Update `docs/STATUS.md` when you finish a piece of work
