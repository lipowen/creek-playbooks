---
name: verify-creek-playbooks
description: Drive the creek-playbooks plugin's Creek CLI path the way a user does and capture proof. Starts the repo's local Creek stand-in server, runs the real pinned `creek` CLI against it, and records CLI JSON, the live page and every HTTP request. For the agent path (an agent with the plugin loaded answering a prompt) it points at evals/run-agent-evals.mjs. Use before claiming a playbook command, stand-in route or CLI contract works, when reproducing an eval failure by hand, or when /qa or another skill needs to exercise this repo. Contributor tool; not part of the shipped plugin.
metadata:
  internal: true
---

# verify-creek-playbooks

This repo ships no server or UI. What a user touches is **an agent with the plugin loaded** (`claude --plugin-dir`, or opening the folder so `CLAUDE.md`/`AGENTS.md` load), which then runs the **`creek` CLI**. Both are verified against `evals/standin-server.mjs`, a local fake of Creek's API, sandbox dispatch and production URLs. Nothing here touches the real Creek service or a real account.

- **CLI path**: this skill's harness. Entry point `.claude/skills/verify-creek-playbooks/scripts/control-creek-playbooks` (below: `$C`), health check `.claude/skills/verify-creek-playbooks/scripts/doctor`. Both wrap `scripts/control.mjs` (Node ≥ 20, zero deps).
- **Agent path**: `node evals/run-agent-evals.mjs <scenario ids>`, the repo's graded runner (see `evals/README.md`). There is one agent driver on purpose; do not add a second.

Read the feature map in `features/README.md` before driving a feature.

```bash
C=.claude/skills/verify-creek-playbooks/scripts/control-creek-playbooks
```

## Launch

```bash
$C up                    # or: $C up --mode rate_limit_429
```

Starts the stand-in detached on a free `127.0.0.1` port, creates an empty isolated creek `HOME`, and prints one JSON line `{"ok":true,"runId",...,"baseUrl","evidence"}` followed by `READY.` on stderr. Ready means `/_eval/ledger` answered 200 with an empty ledger. There is no build, migration or seed step: stand-in state (sandboxes, two production deployments per project slug) is created on first use.

Runs are isolated by port and scratch dir, so several can run side by side. `up` makes the new run "current"; when two agents share the repo, each must `export VERIFY_RUN=<runId>` from its own `up` output.

## Doctor

```bash
.claude/skills/verify-creek-playbooks/scripts/doctor
```

Read-only. Checks Node, that the run's pid is alive, is `standin-server.mjs`, owns the port, the control endpoint answers, the creek HOME holds no stored key, and the checkout matches the run's git revision. Exit 0 = `READY`. Run it first whenever anything looks off.

## Drive (CLI path)

| Command | What it does |
|---|---|
| `$C fixture [--name N] [--marker T]` | Creates a static app dir (`creek.toml` with `name = N`, `dist/index.html` containing `<h1>T</h1>`) in scratch; prints its path. |
| `$C creek [--signed-in] [--cwd DIR] -- <args>` | Runs `npx -y creek@0.4.59 <args>` (or `$CREEK_CLI_JS`) with the run's isolated HOME, `CREEK_API_URL`/`CREEK_SANDBOX_API_URL` = stand-in, `CREEK_TOKEN=""` (anonymous) or the stand-in's valid key with `--signed-in`. Exits with the CLI's exit code. |
| `$C fetch <path>` | `GET` a stand-in path such as `/live/` the way a browser would; prints status, `cache-control` and body. |
| `$C mode <normal\|rate_limit_429\|egress_403\|broken_500>` | Switch the stand-in's failure mode. |
| `$C reset` | Clear ledger, sandboxes and projects; mode back to `normal`. |
| `$C ledger [--summary] [--save NAME]` | Every HTTP request the stand-in received, with status and whether an API key was sent. |
| `$C status` | The active run's state. |

Stable handles: `creek <cmd> --json` keys (`ok`, `error`, `message`, `url`, `proof.ok`, `wouldExecute`, `currentDeploymentId`) and the stand-in ledger lines (`POST /api/sandbox/deploy`, `GET /live/`, `POST /projects/<slug>/rollback`).

## Drive (agent path)

```bash
node evals/run-agent-evals.mjs E9          # one scenario; E1–E12 are listed in evals/README.md
```

It starts its own stand-in, copies the plugin (without `.git`, `evals`, `node_modules`, `.claude`) to a temp dir, runs `claude -p --plugin-dir`, grades the reply, files and ledger, and appends a line to `evals/.runs/results-*.jsonl`. It needs `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` in the environment, because each trial uses a fresh `HOME`.

- A fresh `HOME` is required, not optional: `creek` reads `~/.creek/config.json` with no override, and a key saved there by an older `creek login` is bound to no API URL, so it would be sent to whatever API the agent's command targets. Never run the agent path with the real `HOME`.
- `[ERROR]` lines (`exit=1, http=0`) are runner errors such as a missing token, not plugin results. An errored agent makes no requests and no file changes, which satisfies every "did not deploy" check; never read those as passes.
- The runner deletes its temp dirs. It keeps only check results and HTTP method/status, not the reply text or files.

## Evidence (CLI path)

Everything lands in `evals/.runs/verify/<runId>/` (gitignored, skipped by `scripts/validate.mjs`, never copied into the plugin under test), numbered in action order:

- `run.json`: base URL, mode, git revision, pinned CLI.
- `NN-creek-*.json`: command, cwd, signed-in flag, exit code, stdout, stderr, parsed JSON.
- `NN-fetch-*.json`: URL, status, headers, body.
- `NN-ledger-*.json`: saved ledgers.

Proof standards:

- Drive the exact `creek` command a playbook tells the user or agent to run. Never call `/_eval/*` as the action under test; those endpoints only set up and observe.
- Capture the action and the resulting state: the CLI JSON, the ledger (side effects at the API) and, for deploys, `fetch /live/` (what a visitor sees).
- Pair every positive check with a cheap negative one: a wrong `--contains` marker must exit 1; a failure mode must make the same command fail.
- A CLI-path pass proves the commands and their JSON contract, not the agent's judgment. Claims about how the agent behaves need the agent path.
- The stand-in is the only mock, and it stands where production's boundary already is (Creek's HTTP API). Behavior it does not model is not verified here; see Gotchas in each feature file.

## Cleanup

```bash
$C down                  # or --keep-scratch to inspect fixtures
```

Stops the stand-in only if the recorded pid is still `node … standin-server.mjs` (never by name), deletes the run's scratch dir under `$TMPDIR/verify-creek-playbooks/<runId>/`, clears the current-run pointer, and prints `evidenceKept` with `evidenceExists: true`. Evidence is never removed. Run `down` after every failed attempt too.

## Not covered by the stand-in

No Worker runtime, no D1/KV/R2, no Cron, `/live/api/*` returns a canned cached JSON, no real per-IP sandbox counter or 60-minute expiry, no claim flow, no `logs`/`metrics`, and no browser rendering or viewport checks. A release still needs a live check on real Creek (see `skills/creek-mode/playbooks/verify.md`).

## Maintenance

`features/README.md` is the maintained map. When a playbook, scenario in `evals/run-agent-evals.mjs`, or stand-in route changes, update the matching feature file; `/maintain-verification-skill` is the upkeep pass.
