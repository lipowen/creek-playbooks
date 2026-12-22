# creek-playbooks

[![Agent Skills](https://img.shields.io/badge/standard-Agent%20Skills-blue)](https://agentskills.io)
[![Tested with Creek CLI](https://img.shields.io/badge/creek%20cli-0.4.59-2563eb)](https://www.npmjs.com/package/creek)
[![License](https://img.shields.io/badge/license-Apache%202.0-green)](LICENSE)

Build and test an app on your computer, connect a Creek account when you want to publish, and verify the result on the live site. Use your own language. No account is needed for local work.

These playbooks coordinate tasks across sessions. The [official Creek skill](https://github.com/solcreek/creek/tree/main/skills/creek) and CLI help supply platform details. Installation of a second skill is optional.

## Where to Start

| You are | Start here |
|---|---|
| **New to Creek or to coding agents** | Follow the [quickstart](docs/quickstart.md). You can try your app locally without an account. |
| **Already have an app and just want it deployed** | [Install](#quick-start--install), then say: "Deploy this repo to Creek production. Do not change my code." An existing wrangler config can usually stay; the agent checks the plan first. To deploy on every push, ask for [automatic deploys](skills/creek-mode/playbooks/automate.md). |
| **Want to understand Creek first** | Read [How Creek works](skills/creek-help/references/how-creek-works.md): environments, what previews can reach, config files, and when changes take effect. |

---

## Quick Start & Install

### Universal install ([Agent Skills](https://agentskills.io))

```bash
npx skills add lipowen/creek-playbooks
```

### Zero-install (open the folder)

```bash
git clone https://github.com/lipowen/creek-playbooks.git
```

Open the cloned directory in your coding agent. [`AGENTS.md`](AGENTS.md) (and [`CLAUDE.md`](CLAUDE.md)) activates `creek-mode` immediately with no plugin install required.

### Tool-specific setup

| Tool | Recommended setup | Details |
|---|---|---|
| **Cursor** | Open folder (`AGENTS.md`) or load `.cursor-plugin/plugin.json` | [`docs/adapters/cursor.md`](docs/adapters/cursor.md) |
| **Claude Code** | Open folder (`CLAUDE.md`) or load `.claude-plugin/` marketplace | [`docs/adapters/claude-code.md`](docs/adapters/claude-code.md) |
| **Claude desktop app (Code tab)** | Install into your app's folder; no terminal experience needed | [`docs/adapters/claude-code-desktop.md`](docs/adapters/claude-code-desktop.md) |
| **Antigravity** | Open folder (`AGENTS.md` + `.agents/skills.json`) or install `plugin.json` | [`docs/adapters/antigravity.md`](docs/adapters/antigravity.md) |
| **Codex, Windsurf, Copilot & others** | `npx skills add` or open folder (`AGENTS.md`) | [`docs/adapters/other-agents.md`](docs/adapters/other-agents.md) |

Want your agent to handle setup for you? Hand it [`install.md`](install.md).

### Update

`creek-mode` checks for a newer version at most once a day and asks before updating. To update yourself, or if you installed a version before 0.4.0, see [`install.md`](install.md#update).

### Uninstall

```bash
npx skills remove creek-mode creek-help -y   # add -g for a global install
```

A zero-install checkout needs no removal. See [`docs/quickstart.md`](docs/quickstart.md#4-remove-the-playbooks-when-you-are-done).

---

## First session

> Build a small event registration form. Use sample data, check that a submission survives reload and show me the app locally.

The agent builds in the app folder, tests the behavior and tells you how to reopen it. For a second session, ask “Where did we leave off?”

## When you want to publish

> Publish this app to Creek production and verify the live page. Help me sign up if needed.

The agent checks the project and your CLI identity. If supported, a local agent can open the sign-up page with your agreement. You choose the account and approve access in the browser. Older clients use [terminal login](skills/creek-mode/references/user-steps.md). Keep passwords and API keys out of chat. The agent rechecks the connection, reviews the deployment plan and verifies the live result. A login or preview request alone never authorizes a release.

## Choose a task

You can describe the task directly. [creek-mode](skills/creek-mode/SKILL.md) selects the workflow.

| Goal | Playbooks |
|---|---|
| Decide what to build, try designs and build locally | [discover](skills/creek-mode/playbooks/discover.md), [prototype](skills/creek-mode/playbooks/prototype.md), [start](skills/creek-mode/playbooks/start.md) |
| Find earlier work, adapt an existing repo or edit a feature | [resume](skills/creek-mode/playbooks/resume.md), [migrate-to-creek](skills/creek-mode/playbooks/migrate-to-creek.md), [change](skills/creek-mode/playbooks/change.md) |
| Publish once or automate releases | [ship](skills/creek-mode/playbooks/ship.md), [automate](skills/creek-mode/playbooks/automate.md) |
| Check a page, diagnose a failure or measure performance | [verify](skills/creek-mode/playbooks/verify.md), [bug-fix](skills/creek-mode/playbooks/bug-fix.md), [perf](skills/creek-mode/playbooks/perf.md) |
| Check for leaked data, exposed keys and missing access checks | [security](skills/creek-mode/playbooks/security.md) |
| Recover a live release or manage data, domains and secrets | [rollback](skills/creek-mode/playbooks/rollback.md), [operate](skills/creek-mode/playbooks/operate.md) |

For examples, see [creek-help](skills/creek-help/SKILL.md). For preview data access see [How Creek works](skills/creek-help/references/how-creek-works.md).

## Testing & Verification

All repository checks are tool-agnostic and run locally without consuming cloud quota:

```bash
# 1. Static checks: manifests, frontmatter, playbook shape, links, wording rules
node scripts/validate.mjs

# 2. Creek CLI contract drift check (reads creek --help JSON)
node scripts/check-creek-drift.mjs

# 3. Deterministic grader, safety, and preflight contract tests
node --test evals/evidence.test.mjs evals/update-check.test.mjs

# 4. Deterministic CLI checks against the local stand-in server (zero cloud calls)
node evals/standin-self-test.mjs

# 5. Optional behavioral scenario suite (see evals/README.md)
node evals/run-agent-evals.mjs
```

For tool-specific setup or loader checks, see the matching guide under [`docs/adapters/`](docs/adapters/other-agents.md).

---

## Repository Structure

```text
creek-playbooks/
├── README.md
├── install.md                      # Agent-executable install guide
├── AGENTS.md                       # Universal zero-install entry
├── CLAUDE.md                       # Thin pointer for Claude Code
├── plugin.json                     # Native plugin manifest (root)
├── rules/AGENTS.md                 # Plugin rule entrypoint
├── .agents/skills.json             # Workspace skill discovery config
├── .cursor-plugin/plugin.json      # Cursor adapter manifest
├── .claude-plugin/
│   ├── plugin.json                 # Claude Code adapter manifest
│   └── marketplace.json            # Claude Code marketplace catalog
├── skills/                         # Canonical Agent Skills source
│   ├── creek-mode/                 # Intent router, preflight script, references, 14 playbooks
│   └── creek-help/                 # Prompting guide, recipes, how Creek works
├── docs/
│   ├── quickstart.md
│   ├── instructor-notes.md         # Local demos and publishing in group sessions
│   └── adapters/                   # Per-tool setup & loader notes
├── evals/                          # Local stand-in server & scenario evals
└── scripts/validate.mjs            # Static repository validator
```

---

## Documentation & Community

- **Getting started:** [`docs/quickstart.md`](docs/quickstart.md)
- **Live group sessions:** [`docs/instructor-notes.md`](docs/instructor-notes.md)
- **Contributing:** [`CONTRIBUTING.md`](CONTRIBUTING.md)
- **Changelog:** [`CHANGELOG.md`](CHANGELOG.md)
- **License:** Apache 2.0 — see [`LICENSE`](LICENSE)
