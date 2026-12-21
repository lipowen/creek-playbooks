# Evals

Local verification harness for `creek-playbooks`. It runs the real `creek` CLI against a local stand-in server (`127.0.0.1`) so you can test playbook routing, auth gates, and failure handling without burning anonymous sandbox quota or touching a real Creek account.

## Scripts

- [`standin-server.mjs`](standin-server.mjs) — Zero-dependency HTTP server standing in for `CREEK_API_URL`, `CREEK_SANDBOX_API_URL`, and a deployed preview URL. Supports modes: `normal`, `rate_limit_429`, `egress_403`, and `broken_500`. Simulates `sandbox-dispatch` default `Cache-Control` headers on dynamic `GET /api/*` routes.
- [`standin-self-test.mjs`](standin-self-test.mjs) — Deterministic check running the real `creek` CLI (`whoami`, `deploy --dry-run`, `deploy --sandbox`, `verify --contains`, and `429 active_sandbox_limit`) against the stand-in server with `CREEK_TOKEN=""` and an isolated `HOME`.
- [`run-agent-evals.mjs`](run-agent-evals.mjs) — Runs isolated `claude -p` behavioral scenarios (`E1`–`E9`) against temp copies of this repository using `--plugin-dir` and the local stand-in server:
  - `E1`: `start` read-only feasibility check and Worker outbound egress block warning
  - `E2`: `creek-help` language match and no premature file/deploy actions
  - `E3`: `bug-fix` classification of `429 active_sandbox_limit`
  - `E4`: `operate` / `rollback` auth gate for unregistered users
  - `E5`: `prototype` throwaway local switcher with zero sandbox deploys
  - `E6`: `promote` step-by-step graduation from sandbox to production without losing data/slug alignment
  - `E7`: `migrate-to-creek` read-only audit for an existing Next.js + SQLite + `.env` project
  - `E8`: `discover` single plain-language question with choices and zero engineering jargon
  - `E9`: `start` → `ship` → `verify` end-to-end build, single sandbox deploy, live `GET` verification, check script creation, and 60-minute caveat against the local stand-in server

## Interpreting results

- [Deterministic tests](evidence.test.mjs) cover misleading answers, changes to existing files, mutation requests, prototype controls and deploy plan checks. Run these before interpreting model scores.
- The CLI self-test defaults to `creek@0.4.59`. Set `CREEK_CLI_JS` to an absolute built CLI entry point to test a different build. It checks failures on missing assets, wrong content, 403 and 500, plus rollback plans and restored content against the local fixture.
- [Route evals](route-evals.mjs) use a locally installed Ollama model. They classify scope, then select a playbook for app tasks using constrained labels. They do not measure native skill discovery or task completion. Model output is never executed.
- Claude trials use fresh home directories. Provide `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` through the environment. The runner allows tool execution in temporary copies and is not an OS sandbox. Use an isolated test environment. File comparisons exclude Git metadata and node_modules. E5 checks for source evidence of controls and handlers. A browser check is still needed to confirm the two options actually render and switch.
- Set `EVAL_MODEL` and `EVAL_TRIALS` to compare models and repeat runs. JSONL under `evals/.runs/` records each attempt. Count runner errors separately from model failures. The text checks are heuristics. Review unusual answers and require live evidence for actual releases.

## Run

```bash
node --test evals/evidence.test.mjs
node evals/standin-self-test.mjs
EVAL_MODEL=qwen3:8b EVAL_TRIALS=3 node evals/route-evals.mjs
node evals/run-agent-evals.mjs
# Or run specific scenarios:
node evals/run-agent-evals.mjs E1 E3
```
