# Course guide for the coding agent

What runs through the course, and where to find what each day covers, so you can answer the student's questions. The student can read it too.

## The route for cheap or free models

`course/cheap_llm_instructions/` has the same files as `course/instructions/`, with simpler prompts and a smaller build, for students on cheap or free models. Each file starts with what's different from the main instructions. The student builds a simpler CRM:

- **Week 1 Day 3:** the MVP has four pages and three kinds of record (organizations, contacts and deals). The pages are a dashboard with three figures and two bar charts, and a table for each kind of record with an Add form. There's no editing, deleting, search, page for each record, pipeline board or activities. The student replaces `docs/intent.md` with the smaller intent in the Day 3 file. The agent makes one mockup of the dashboard, and the student checks it by eye.
- **Week 1 Day 4:** the harness with fewer checks, with no coverage target, complexity limit or ty. CI runs `npm run check:quick` from the start. The git pre-commit hook stays, and the coding agent's hook for `.env` is optional. Dark mode has a shorter intent.
- **Week 1 Day 5:** one subagent, the reviewer, and no ui-check. Then sign-in and a shared database on Supabase, deployed to Render, with no search, user menu or record of who added each record. `npm run dev` and the tests use SQLite and a made-up user. The spec stays in one file, `docs/spec.md`.
- **Week 2 Days 2 to 4:** lectures only, with nothing to build.
- **Week 2 Day 5:** a pipeline board in place of the AI Copilot, with no model calls in the app, deployed to Render. The assignment is any small change the student chooses.

On every build day the agent builds one phase of the plan per fresh session, and the student commits after each phase ("Build: phase 1" and so on).

When you help a student on this route:

- Keep each task small, and suggest a fresh session when one runs long.
- Don't suggest the reference build's branches. They hold the full build, which is much bigger than the student's. A student who wants to look at the reference build uses a second clone in a folder of its own, as `course/cheap_llm_instructions/week2day2.md` shows, so their own build and database stay as they are.
- The week guides describe the main route. Most of their "Watch out for" points apply here too, such as those on Supabase, Render, CI and gitleaks. Skip the ones about ui-check, the spec split, search, the user menu and the Copilot.

## Models and usage limits

The course's own builds use Claude Opus, the largest model, on a larger plan. On a smaller plan, such as Claude Pro ([claude.com/pricing](https://claude.com/pricing)), recommend the agent's medium-size model: Sonnet in Claude Code (choose it with `/model`), or the equivalent in another agent. It handles the course's builds and leaves room in the plan's limits.

The heaviest day of Week 1 is Day 3, when the agent builds the MVP: about four hours of agent time in all, nearly two of them for the build. On Opus, the reference Day 3 build used roughly a third of a Claude Pro plan's weekly allowance. Sonnet uses less of it.

Plans also have a five-hour limit, and a long build can reach it. The agent stops and says when the limit resets. Nothing is lost: after the reset, ask it to carry on in the same session. In Claude Code, `claude --continue` reopens the last session if the terminal was closed, and `/usage` shows how much of the plan's limits is left.

Each week has its own guide, with what each day covers and what to watch out for: `course/for_agents/AGENT_GUIDE_WEEK1.md` and `course/for_agents/AGENT_GUIDE_WEEK2.md`.
