# Accountable

SIDENOTE: For help with the course, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

## Testing

- `npm test` runs every test: backend unit tests (pytest), frontend unit tests (Vitest) and end-to-end tests (Playwright, in installed Chrome). It runs all three suites even if one fails, prints a summary, and exits non-zero if any test failed.
- One suite at a time: `npm run test:backend`, `npm run test:frontend`, `npm run test:e2e`.
- The tests use their own database and ports, so they never touch `data/accountable.db` and can run beside `npm run dev`.
- Run `npm test` before calling a change done, and fix failures at their root cause rather than weakening a test.

Update `docs/STATUS.md` when you finish a piece of work
