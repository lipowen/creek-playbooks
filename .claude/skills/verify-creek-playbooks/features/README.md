# creek-playbooks verification map

This directory is the maintained source for verifying what a Creek user gets from creek-playbooks. Read this index, then use the matching feature file as the recipe. `$C` is `.claude/skills/verify-creek-playbooks/scripts/control-creek-playbooks`.

## Baseline preconditions

- `$C up` has printed `READY.` and `.claude/skills/verify-creek-playbooks/scripts/doctor` exits 0.
- Agent recipes run `node evals/run-agent-evals.mjs <ids>`, which needs `CLAUDE_CODE_OAUTH_TOKEN` or `ANTHROPIC_API_KEY` in the environment and starts its own stand-in.
- The stand-in starts empty in mode `normal`. CLI recipes call `$C reset` themselves.
- Never drive a stand-in this run did not start. Pin your run with `export VERIFY_RUN=<runId>` when other agents may be working in the repo.

## Two entry points per feature

Every feature is reachable two ways, and a proof names which one it used:

- **Agent**: the user asks in plain language; the plugin routes to a playbook. Driven with `node evals/run-agent-evals.mjs <scenario id>`, which grades the reply, files and ledger.
- **CLI**: the `creek` commands the playbook directs. Driven with `$C creek`. This proves the commands and their JSON contract against the stand-in, not the agent's judgment.

An agent-path claim is not verified by a CLI-path run, or the reverse.

## Proof and skip reporting

- Save the ledger (`$C ledger --save <label>`) after each journey; it is the side-effect record.
- A runner `[ERROR]` line is a harness error (for example, no token): report it as such, never as pass or fail of the feature.
- Report an unreachable path with the command tried and the unmet precondition.
- Do not weaken a check to make a journey pass. A missing precondition goes in that feature's Gotchas.

## Features

- [Ship and verify a first app](./ship-verify.md) covers sandbox deploy, `creek verify`, the live page, and the agent's start → ship → verify path.
- [Deploy failure triage](./failure-triage.md) covers the 429 sandbox limit, 403 outbound block and 500 live errors, by CLI and by the bug-fix playbook.
- [Production rollback and the sign-in gate](./rollback-auth-gate.md) covers listing deployments, rollback dry-run and execution, and refusal when not signed in.
- [Guidance-only requests](./guidance-intents.md) covers help, discover, feasibility, promote and migrate requests that must answer without files or deploys.
