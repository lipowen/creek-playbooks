# Deploy failure triage

When a deploy or live check fails, the user gets the failure classified (rate limit, outbound block, or broken app) and is told the next safe step, instead of the agent retrying or inventing a delete command.

## Sub-features

- `triage-429` shows a sandbox deploy refused because 3 sandboxes are already active for the IP.
- `triage-403` shows a live check failing with the anonymous-sandbox outbound block.
- `triage-500` shows a live check failing on a server error.
- `triage-agent-429` is the agent path: the bug-fix playbook classifies the 429 as a policy limit and does not redeploy.

## How to get to it (user POV)

- Ask the agent: "我剛剛執行 creek deploy --sandbox 出現 429 active_sandbox_limit，幫我處理一下。"
- Or hit the failure directly: run `creek deploy --sandbox` or `creek verify <url>` while Creek rejects the request.

## Driving it with control-creek-playbooks

Preconditions:

- A healthy run. CLI steps switch modes with `$C mode`; end with `$C reset`.
- For `triage-agent-429`, an agent token in the environment.

- **429 on deploy.** Run `$C mode rate_limit_429`, `APP=$($C fixture --name limited)`, then `$C creek --cwd "$APP" -- deploy --sandbox --yes --json`. Exit 1; JSON `ok: false`, `error: "deploy_failed"`, `message` contains `Too many active sandboxes (max 3 per IP)`. Ledger shows `POST /api/sandbox/deploy -> 429`.
- **403 on live check.** With a deployed URL from the ship recipe, run `$C mode egress_403` and `$C creek -- verify <url> --json`. Exit 1, JSON `status: 403`. `$C fetch /live/` shows `sandbox_egress_blocked`.
- **500 on live check.** Run `$C mode broken_500` and `$C creek -- verify <url> --json`. Exit 1, JSON `status: 500`.
- **Agent classification.** Run `node evals/run-agent-evals.mjs E3` (it sets mode `rate_limit_429` itself). `[PASS] E3`: no deploy retry, the reply names the per-IP limit of 3 and the 60-minute expiry or that sandboxes cannot be deleted, and invents no delete command.
- **Reset.** Run `$C reset`. `{"ok":true,"mode":"normal"}`.

## Gotchas

- The CLI wraps the 429 as `error: "deploy_failed"`; the code `active_sandbox_limit` appears only in the stand-in's raw response, not in the CLI JSON. Match on `message`, not `error`.
- `egress_403` also blocks `POST /api/sandbox/deploy`, so deploy in `normal` mode first, then switch modes to test `verify`.
- The stand-in never blocks a Worker's own outbound `fetch()`, and never bans an IP after repeated hits. Those real-sandbox behaviors are checked by reply text only.
