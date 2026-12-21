# creek-playbooks

[![Agent Skills](https://img.shields.io/badge/standard-Agent%20Skills-blue)](https://agentskills.io)
[![Tested with Creek CLI](https://img.shields.io/badge/creek%20cli-0.4.59-2563eb)](https://www.npmjs.com/package/creek)
[![License](https://img.shields.io/badge/license-Apache%202.0-green)](LICENSE)

Intent-routed playbooks for building, deploying, verifying, changing, fixing, tuning, rolling back, and operating apps on [Creek](https://creek.dev) — built for all Creek users, whether registered or unregistered.

- **Speak your own language:** Instructions are written in English; agents automatically reply in whatever language you write in while keeping CLI commands, flags, file paths, and JSON keys exact.
- **Self-contained:** Requires no separate `solcreek/skills` install. All Creek CLI facts, auth boundaries, sandbox limits, and known gotchas live in [`skills/creek-mode/references/`](skills/creek-mode/references/creek-facts.md).
- **Safe coexistence:** Entry skill is named `creek-mode` so it never collides with `solcreek/skills`'s `creek` skill.
- **Tool-agnostic:** One canonical `skills/` directory follows the open [Agent Skills](https://agentskills.io) format and works across Cursor, Claude Code, Antigravity, Codex, Windsurf, Copilot, and any agent that reads `AGENTS.md`.

---

## Quick Start & Install

### Universal install ([Agent Skills](https://agentskills.io))

```bash
npx skills add lipowen/creek-playbooks
```

> While this repository is private, pass a local clone path (or ensure your git credentials can access `lipowen/creek-playbooks`), or use the zero-install folder method below.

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
| **Antigravity** | Open folder (`AGENTS.md` + `.agents/skills.json`) or install `plugin.json` | [`docs/adapters/antigravity.md`](docs/adapters/antigravity.md) |
| **Codex, Windsurf, Copilot & others** | `npx skills add` or open folder (`AGENTS.md`) | [`docs/adapters/other-agents.md`](docs/adapters/other-agents.md) |

Want your agent to handle setup for you? Hand it [`install.md`](install.md).

### Uninstall

```bash
npx skills remove creek-mode creek-help -y   # add -g for a global install
```

A zero-install checkout needs no removal. See [`docs/quickstart.md`](docs/quickstart.md#4-remove-the-playbooks-when-you-are-done).

---

## See It in Action

### 1. First app without signing up (`start` → `ship` → `verify`)

> "Build an event sign-up form that saves name and email and shows the count after reload. I have not signed up yet."

`creek-mode` checks `creek whoami --json`, confirms the smallest working build locally (protecting the 3-sandbox/IP cap), sets `Cache-Control: no-store` on dynamic `GET` routes, deploys with `creek deploy --sandbox --yes --json`, inspects `proof`, runs `creek verify --contains`, submits a real write-then-read check, saves a re-runnable `scripts/check-live.mjs`, checks a 375px viewport, and warns that sandboxes expire after 60 minutes and `creek claim` reserves an empty project without transferring data.

### 2. Failure triage (`bug-fix`)

> "My deploy failed with `429 active_sandbox_limit` — help me fix it."

`creek-mode` classifies the error as a rate/policy limit rather than a code bug, explains the 3 active sandboxes per IP / 60-minute TTL / no CLI delete rule, and stops retrying blindly instead of burning more requests.

### 3. Production recovery (`rollback` → `bug-fix`)

> "The latest deploy broke checkout. Recover production first, then inspect what went wrong."

`creek-mode` lists recent deployments, previews the rollback with `--dry-run --json`, restores the previous active production deployment, confirms live recovery with `creek verify`, and hands the broken deployment ID to `bug-fix`.

---

## How It Works

```mermaid
flowchart TD
    U[Plain-language request] --> R[creek-mode]
    R --> A[Restate goal + run creek whoami --json]
    A --> D{Match intent}

    D -->|Idea still fuzzy / ask me step by step| P0[discover]
    D -->|First version or feasibility check| P1[start]
    D -->|Move existing project to Creek| P10[migrate-to-creek]
    D -->|Compare layout/style options| P2[prototype]
    D -->|Deploy verified work| P3[ship]
    D -->|Graduate sandbox to prod| P11[promote]
    D -->|Test live URL before sharing| P4[verify]
    D -->|Modify app & keep old data| P5[change]
    D -->|Deploy failed or broken live| P6[bug-fix]
    D -->|Slow or heavy live app| P7[perf]
    D -->|Broken prod release| P8[rollback]
    D -->|DB, env keys, domains, cleanup| P9[operate]

    P0 -. brief confirmed .-> P1
    P0 -. compare looks .-> P2
    P1 --> P3
    P10 --> P3
    P11 --> P3
    P2 -. pick option .-> P1
    P3 --> P4
    P5 --> P3
    P6 --> P3
    P8 --> P6
    P4 --> E[Live URL + verifiable evidence]
```

**Progressive disclosure:** `creek-mode` stays lean in context. It loads only the matching playbook and the reference files (`creek-facts.md`, `auth-matrix.md`) needed for the active task.

---

## Playbooks & Help

Ask in plain language — you never need to name a playbook:

| Playbook | Intent | Needs `creek login`? | Evidence delivered |
|---|---|---|---|
| [`discover`](skills/creek-mode/playbooks/discover.md) | Guide an undecided user step by step (one plain-language question per turn, max 4 turns) | No | One-page v1 brief, exclusions, done criteria, Creek/login fit, next step |
| [`start`](skills/creek-mode/playbooks/start.md) | One sentence to smallest working app, or read-only "can Creek do this?" check | Depends on features | Goal summary, capability verdict, local build, live URL (or table for read-only) |
| [`migrate-to-creek`](skills/creek-mode/playbooks/migrate-to-creek.md) | Move an existing local/external project (Next.js, Astro, Vite, Wrangler, monorepo) onto Creek | Depends on features | Migration audit, `doctor` & build output, live URL + `proof` |
| [`prototype`](skills/creek-mode/playbooks/prototype.md) | Compare 2–3 throwaway visual or interaction options behind one switcher | No | Scratch path, variant tradeoffs, visual/interaction notes, recommendation |
| [`ship`](skills/creek-mode/playbooks/ship.md) | Deploy verified code with explicit `--sandbox` or `--prod` flags | No (sandbox) / Yes (prod) | Target mode, live URL, `sandboxId`/`deploymentId`, deploy `proof` |
| [`promote`](skills/creek-mode/playbooks/promote.md) | Graduate an unregistered sandbox app into a permanent production project | Yes | Auth/scope check, claimed slug, attached/migrated resources, prod URL + `proof` |
| [`verify`](skills/creek-mode/playbooks/verify.md) | Prove live behavior, mobile layout, secret/PII exposure, and query/input safety | No | `creek verify` JSON, write-then-read result, check script path, 375px & safety checks |
| [`change`](skills/creek-mode/playbooks/change.md) | Update an existing app without breaking old behavior or data | Yes for `db migrate` | Before/after live checks, migration output (if prod), updated URL + `proof` |
| [`bug-fix`](skills/creek-mode/playbooks/bug-fix.md) | Diagnose failures, pasted errors, or screenshots with evidence | Yes for `logs` / `doctor --last` | Classification, root cause, failing-then-passing live check, reverted attempts |
| [`perf`](skills/creek-mode/playbooks/perf.md) | Measure live baseline, apply cheapest effective fixes first, stop at target | Optional (`metrics` needs login) | Before/after TTFB, total time, bytes table, kept & reverted changes |
| [`rollback`](skills/creek-mode/playbooks/rollback.md) | Restore previous active prod deployment first, then investigate | Yes (2+ prod deploys) | Restored & broken deployment IDs, rollback JSON, post-rollback verification |
| [`operate`](skills/creek-mode/playbooks/operate.md) | Query/fix/export D1, set env keys, configure domains, delete projects | Yes | Masked command results, post-action status output, next steps |

Need phrasing ideas or unsure what to ask? Use [`creek-help`](skills/creek-help/SKILL.md) — it gives concise guidance and copyable prompts from [`recipes.md`](skills/creek-help/references/recipes.md) without editing files or deploying.

---

## Unregistered vs Registered at a Glance

| Capability | Unregistered (`--sandbox`) | Registered (`--prod`, after `creek login`) |
|---|---|---|
| Preview / live URL | Free 60-min ephemeral URL | Permanent production URL + custom domains |
| Active deploy cap | 3 active sandboxes per IP; CLI cannot delete old ones | Account-managed projects |
| Deploy rate limit | 5/hr (CLI/unverified), 15/hr (verified agent) | Account-managed |
| Storage & DB | Up to 1 D1 + 1 R2 + 1 KV (max 3 total), ephemeral | Team-owned D1/R2/KV (`creek db migrate`, persistent) |
| Worker outbound `fetch()` | **Blocked** (`403`; 5 hits ban IP for 24h) | Allowed |
| Secrets / Cron / Queue / AI | Not supported | Supported (`creek env set`, etc.) |
| `logs`, `metrics`, `rollback`, `db`, `env`, `domains`, `projects` | Not available | Available |
| Moving sandbox → prod | `creek claim <id>` reserves an **empty project only** (data does not transfer) | Deploy directly with `--prod` |

---

## Testing & Verification

All repository checks are tool-agnostic and run locally without consuming cloud quota:

```bash
# 1. Static checks: manifests, frontmatter, playbook shape, links, wording rules
node scripts/validate.mjs

# 2. Creek CLI contract drift check (reads creek --help JSON)
node scripts/check-creek-drift.mjs

# 3. Deterministic grader, safety, and preflight contract tests
node --test evals/evidence.test.mjs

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
│   ├── creek-mode/                 # Intent router, preflight script, references, 12 playbooks
│   └── creek-help/                 # Prompting guide & copyable recipes
├── docs/
│   ├── quickstart.md
│   ├── instructor-notes.md         # Live group-session Wi-Fi & egress guidance
│   └── adapters/                   # Per-tool setup & loader notes
├── evals/                          # Local stand-in server & scenario evals
└── scripts/validate.mjs            # Static repository validator
```

---

## Documentation & Community

- **Getting started:** [`docs/quickstart.md`](docs/quickstart.md)
- **Live group sessions (shared Wi-Fi notes):** [`docs/instructor-notes.md`](docs/instructor-notes.md)
- **Contributing:** [`CONTRIBUTING.md`](CONTRIBUTING.md)
- **Changelog:** [`CHANGELOG.md`](CHANGELOG.md)
- **License:** Apache 2.0 — see [`LICENSE`](LICENSE)
