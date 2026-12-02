# AI SDLC: The AI-Native Software Engineer in the Agentic Era

## Accountable: the course project

![An alien holds a model ship by Tower Bridge at sunrise](assets/accountable.jpg)

This is the repo that accompanies the course. Accountable is a business management system: a sales CRM that grows into a full Business OS, including ERP. Over the two weeks you and your coding agent build it together, using the practices the course teaches.

_If you're looking at this in VS Code or Cursor, right-click `README.md` in the Explorer on the left and choose **Open Preview** to see it formatted._

## What's in this repo

- `docs/`: the documents for Accountable, such as what we build and the tech stack it uses. [docs/STATUS.md](docs/STATUS.md) says how to run it.
- `course/`: your guides. [course/SETUP.md](course/SETUP.md) installs the tools, and [course/coding_agents/](course/coding_agents/) has the steps for each coding agent.
- `course/for_agents/`: guides for your coding agent, so it can help you with the course.
- `course/cheap_llm_instructions/`: each day with simpler prompts and a smaller build, for cheap or free models.
- `AGENTS.md`: the instructions your coding agent reads at the start of each session.

The guides for each coding agent:

- [Claude Code](course/coding_agents/claude_code.md)
- [Codex](course/coding_agents/codex.md)
- [GitHub Copilot](course/coding_agents/github_copilot.md)
- [Cursor](course/coding_agents/cursor.md)
- [OpenCode](course/coding_agents/opencode.md)
- [Pi](course/coding_agents/pi.md)
- [Antigravity CLI](course/coding_agents/antigravity.md)

## For immediate help

Just ask your coding agent. It knows it's working on this course, and the guides in `course/for_agents/` tell it what each day covers.

## The journey

### Week 1: Ready for industry today

**Day 1: The AI SDLC.** No code yet: the course, the job market and the lifecycle we follow.

**Day 2: Coding agents crash course.** Install the tools and your coding agent ([course/SETUP.md](course/SETUP.md)), set it up one piece at a time (instructions, settings, permissions, an MCP server, a skill, a plugin), then check your repo and commit it. The steps for your agent are in [course/coding_agents/](course/coding_agents/).

**Day 3: Anthropic AI-SDLC.** Build the MVP of Accountable, a sales CRM for one person, and take it through each stage of Anthropic's AI-native SDLC on a branch: Plan, Design, Build, Test, Deploy and Maintain. Fork the repo at the start of the day.

**Day 4: Harness engineering.** Add a harness to Accountable: your coding standards, `npm run check`, hooks for git and your coding agent, and CI on GitHub. Then add dark mode through the six stages, with the harness in place.

**Day 5: Subagents and Agent Teams.** Add two subagents, a code reviewer and a UI checker. Then take one change through the six stages: sign-in and a shared database on Supabase, search, and a user menu, ending with the app live on Render.

### Week 2: Positioned for the industry of the future

**Day 1: AI SDLC in Industry.** No code today: how the AI SDLC lifecycles work for teams, with AWS's AI-DLC v2 in the most detail. The day ends with a demo of git worktrees.

**Day 2: Deliver as a Team.** A team builds two features at the same time: products and company settings. The lead prepares `main` first, then two developers each build one feature with their own coding agent in their own worktree, and the person who merges brings both together.

**Day 2 optional extra: AWS AI-DLC.** Use Claude Code and AWS's AI-DLC v2 to build Accountable Status, a status page for Accountable.

**Day 3: Large Codebases, Security, Testing.** A bigger team builds quotes, invoices and bills at the same time, and the integration lead merges them, tracking down a bug along the way. Then the lead makes one Money section while four developers work on the merged code: a review, a refactor, the sample data and a cash flow chart.

**Day 3 optional extra: a large codebase.** Use Claude Code to make a small change to Odoo, a suite of business apps with about 3 million lines of code.

**Day 4: Cloud Agents, Software Factory.** A software factory builds the accounting side of Accountable. Each issue starts a coding agent on GitHub's own computers, which takes it through the six stages and opens a pull request. A second agent reviews each one, and the lead merges. The books come first, then profit and loss, a balance sheet, the journal, aged balances, and an invoice made from an accepted quote.

**Day 4 optional extra: Claude Code Projects.** Use Claude Code Projects to build Accountable Support, a ticket system for the support team behind Accountable.

**Day 5: Capstone.** Build an AI Copilot into your own version of Accountable: a panel where you ask about your CRM and books in plain English and have it make changes for you. You take it through the six stages from one intent, then deploy it to Render. Its model comes from OpenRouter, which offers free models. Then your assignment: an import from Salesforce, Pipedrive or another CRM of your choice.
