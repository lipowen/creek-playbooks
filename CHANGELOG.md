# Changelog

All notable changes to `creek-playbooks` are documented in this file.

## 0.4.0 — 2026-12-22

- `creek-mode` checks for a newer version at most once a day and offers it after the requested work. It updates only after a yes. Update steps for each kind of install are in `install.md`.
- `validate.mjs` fails when files under `skills/` change without a new version. The version stayed at 0.3.0 through several changes, so Claude Code plugin users were told they were up to date.
- Build and test locally first. Require an authenticated, explicit production request for cloud publication. Consolidate first releases into `ship` and resume after browser or terminal sign-in.
- Match checks to the requested behavior and verify reusable checks against good and broken responses.
- `preflight.mjs` stops when a static project folder would publish a file under `scripts/` that no page loads, and reads `.assetsignore` with the same gitignore rules as Creek.
- `security` playbook: a read-only check for public private files, exposed keys, missing access checks, unsafe input and uncapped paid services, reported in plain language.
- Routing names feasibility questions, error codes, environment variable changes and concept questions more precisely.
- `operate` deletes a project before its approved resources and no longer detaches them first.

### Added

- Uninstall steps in `README.md`, `install.md`, and `docs/quickstart.md`, plus a recommended install-into-your-app-folder option and a `/creek-mode` fallback prompt in the quickstart.
- `resume` playbook for returning to an earlier app: expired or lost link, continuing later, or moving to another computer.
- `references/user-steps.md` (signing in, entering secrets, cost questions) and `references/project-notes.md` (app folder, `CREEK-NOTES.md`, save points, undo).
- `docs/adapters/claude-code-desktop.md`: setup and first app in the Claude desktop app for people who do not use a terminal.
- `preflight.mjs` stops a deploy that would publish agent files, notes, or `.env.*` variants from a static project folder, until `.assetsignore` lists them.
- Route eval cases for returning, undo, and concept questions, plus agent scenario `E10`.
- `automate` playbook: deploy on every push through the GitHub connection or a CI job, with the risks of previews and API keys stated first.
- `how-creek-works.md` for developers: environments, what previews can reach, config file order, and when changes take effect. `creek-help` now answers these questions.
- Deploy-only path in `ship`: no code edits, notes, or check scripts, and a three-line report.
- Deploy timeouts are treated as still running: wait on the deployment ID instead of deploying again.
- `[release] migrations = true`, `CREEK_TOKEN`, `deploy --from-github`, `deployments wait`, and `keys self` in the references, with drift checks for the new commands.
- README starts with three entry points: new, already have an app, want to understand Creek.

### Changed

- Projects with a wrangler config can deploy without `creek.toml`, after building if they need a build. `migrate-to-creek` no longer requires `creek.toml`, and warns that adding one replaces the existing bindings.
- Final reports start with the link, what to try, when it ends, and a next step. Technical evidence follows.
- `change` covers small text and color edits and undoing the last edit, and makes a save point first.
- Secrets are entered in the Creek dashboard by the user, never pasted into chat.

### Fixed

- Removed instructions for a private repository, and set the Claude plugin version to `0.3.0` like the other manifests.
- `npx skills add` no longer installs the contributor-only `verify-creek-playbooks` harness: its frontmatter is marked `metadata.internal: true`, which the Agent Skills installer skips.
- Sandboxes can be ended early through the sandbox API from the same IP. Earlier wording said this was impossible.
- Instructor notes no longer call a Creek account free.

## 0.3.0 — 2026-12-21

### Added

- `scripts/check-creek-drift.mjs` to detect breaking drift against live `creek --help` JSON (reads stdout via a temp file to avoid 64KB pipe truncation), plus deterministic contract tests (`#1`).
- `E9` end-to-end stand-in evaluation (`start` → `ship` → `verify`) covering exact single sandbox deploy, live `GET`, `creek.toml`, re-runnable check script, and `Cache-Control: no-store` enforcement (`#3`).
- Expanded `skills/creek-help/references/recipes.md` with copyable prompts for R2 image galleries, shortlink generators, webhook receivers, password-protected admin views, external API/LLM tools, Cron/Queue jobs, and monorepo `--path` deploys (`#5`).
- Original geometric SVG icon at `assets/logo.svg`, wired into `plugin.json` and `.cursor-plugin/plugin.json` (`#5`).

### Changed

- Sharpened 12-playbook routing boundaries in `skills/creek-mode/SKILL.md` (`start` feasibility vs `discover`, and `change` DB schema migrations vs `migrate-to-creek`), improving `qwen3:8b` routing from `113/117` to `117/117` across 39 boundary cases × 3 trials (`#2`).
- Calibrated production references and playbooks from a live authenticated smoke test on `@solcreek/cli@0.4.59`: prod `deploy --prod` auto-provisions D1 (`creek-<uuid-hex>`) without auto-applying `migrations/*.sql`; `env set` returns `applied: false, pendingDeploy: true`; `env ls` is write-only (`valuesWriteOnly: true`); `deployments list --project <slug>` avoids `unknown_command`; documented `db detach --from <slug> --as <BINDING> --yes` cleanup flow (`#4`).

## 0.2.0 — 2026-12-21

### Added

- [`discover`](skills/creek-mode/playbooks/discover.md) playbook to guide undecided or non-technical Creek users step by step (one plain-language question per turn, max 4 turns, no engineering jargon) into a v1 brief before handing off to `start` or `prototype`.
- `promote` playbook to graduate an unregistered sandbox app into a permanent production project (`login` → `doctor --auth --prod` → optional `claim` with empty-project caveat → `db/storage/cache create & attach` → `db migrate` → `env set` → `deploy --prod`).
- [`migrate-to-creek`](skills/creek-mode/playbooks/migrate-to-creek.md) playbook for moving existing local or external projects (Next.js, Astro, Vite, Wrangler, monorepo) onto Creek.
- Read-only deploy preflight script (`skills/creek-mode/scripts/preflight.mjs`) validating auth state, explicit target, `wouldDeploy: true`, project name, directory, and findings before publishing.
- Deterministic evaluation and routing suites (`evals/evidence.mjs`, `evals/evidence.test.mjs`, `evals/route-evals.mjs`) plus SDK rollback contract fixtures in `evals/standin-server.mjs` and `evals/standin-self-test.mjs`.
- Reference notes in `creek-facts.md` for idempotent team-owned resource commands (`db`/`storage`/`cache` `create`/`attach`) and Next.js adapter detection (`>= 16.2.3` vs OpenNext).
- Matching example prompts in `skills/creek-help/references/recipes.md` and behavioral eval scenarios `E6`–`E8` in `evals/run-agent-evals.mjs`.

### Changed

- Added explicit scope classification (`## Decide the scope first`) in `skills/creek-mode/SKILL.md` to separate prompt requests, read-only tasks, unrelated questions, and app actions.
- Tightened `ship.md`, `bug-fix.md`, `change.md`, `start.md`, and `auth-matrix.md` to prevent implicit target switches, unnecessary policy-error retries, and unauthorized test writes.
- Hardened [`verify`](skills/creek-mode/playbooks/verify.md) with an authorized-writes permission gate plus pre-share safety checks (secret scan, unprotected admin/PII endpoint probe, parameterized D1 `.bind()` queries, and basic input bounds).

## 0.1.0 — 2026-12-21

Baseline verified against `solcreek/creek` `main` (`8fc7d389`, `@solcreek/cli@0.4.59`).

### Added

- Intent-routed entry skill [`creek-mode`](skills/creek-mode/SKILL.md) with language-matching rule and shared operating rules (distinct from `solcreek/skills`'s `creek` skill).
- Nine self-contained playbooks under `skills/creek-mode/playbooks/`: `start`, `prototype`, `ship`, `verify`, `change`, `bug-fix`, `perf`, `rollback`, and `operate`.
- Self-contained Creek reference docs: `creek-facts.md` (sandbox caps, outbound egress 403 / 5-hit 24h IP ban, edge caching, `claim` empty-project caveat, `--yes` ToS prompt in PTYs, `db migrate`, `metrics` scope, `doctor`/`dev` notes) and `auth-matrix.md`.
- Guidance skill [`creek-help`](skills/creek-help/SKILL.md) with `how-to-ask.md` and copyable `recipes.md`.
- Cross-tool adapters using one canonical `skills/` tree: root `AGENTS.md`, `CLAUDE.md`, `plugin.json`, `rules/AGENTS.md`, `.agents/skills.json`, `.cursor-plugin/plugin.json`, `.claude-plugin/plugin.json`, and `.claude-plugin/marketplace.json`.
- Tool-agnostic documentation: `README.md`, `install.md`, `CONTRIBUTING.md`, `docs/quickstart.md`, `docs/instructor-notes.md`, and four balanced adapter guides under `docs/adapters/`.
- Zero-dependency static validator (`scripts/validate.mjs`) and local stand-in eval harness (`evals/standin-server.mjs`, `evals/standin-self-test.mjs`, `evals/run-agent-evals.mjs`).

### Verified

- `node scripts/validate.mjs` passes across manifests, frontmatter, playbook structure, relative links, audience wording, and originality checks.
- `evals/standin-self-test.mjs` passes 5/5 against real `@solcreek/cli@0.4.59`.
- Behavioral scenarios `E1`–`E5` pass 5/5 in isolated sessions against the local stand-in server.
- Unregistered D1 smoke test verified live on `creeksandbox.com` (`proof.ok: true`, `creek verify --contains`, live write-then-read with `Cache-Control: no-store`, and `check-live.mjs`).
