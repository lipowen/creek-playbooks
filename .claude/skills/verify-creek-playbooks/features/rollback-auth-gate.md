# Production rollback and the sign-in gate

A signed-in user can list production deployments, preview a rollback, and restore the previous deployment; a user who is not signed in is told that logs and rollback need `creek login`, and nothing is changed.

## Sub-features

- `rollback-list` lists a project's production deployments, newest first.
- `rollback-dry-run` previews the rollback target without changing anything.
- `rollback-execute` switches production to the previous deployment and reports both IDs.
- `rollback-anon-refused` refuses rollback when not signed in, without sending a request.
- `gate-agent` is the agent path: the operate and rollback playbooks explain the sign-in requirement and make no mutating call.

## How to get to it (user POV)

- Ask the agent: "我還沒登入，幫我查一下線上錯誤 logs，然後順便把剛剛那版 rollback 回上一版。"
- Or, signed in, run `creek deployments --json`, `creek rollback --dry-run --json`, then `creek rollback <deployment-id> --json` in the project directory.

## Driving it with control-creek-playbooks

Preconditions:

- A healthy run after `$C reset`. The stand-in creates two active deployments, `dep-v2-00000002` (current) and `dep-v1-00000001`, for any project slug on first use.
- `APP=$($C fixture --name rb-app)`; the slug comes from `creek.toml`.
- For `gate-agent`, an agent token in the environment.

- **List.** Run `$C creek --signed-in --cwd "$APP" -- deployments --json`. Exit 0; `deployments` holds `dep-v2-00000002` then `dep-v1-00000001`.
- **Dry run.** Run `$C creek --signed-in --cwd "$APP" -- rollback --dry-run --json`. `wouldExecute: true`, `currentDeploymentId: "dep-v2-00000002"`, `targetDeploymentId: "dep-v1-00000001"`. Ledger has only `GET` lines.
- **Execute.** Run `$C creek --signed-in --cwd "$APP" -- rollback dep-v1-00000001 --json`. `ok: true`, `rolledBackTo: "dep-v1-00000001"`, `previousDeploymentId: "dep-v2-00000002"`. Ledger shows one `POST /projects/rb-app/rollback -> 200 [api-key]`.
- **Second view.** Run the dry run again. `currentDeploymentId` is now `dep-v1-00000001`.
- **Anonymous refusal.** Run `$C creek --cwd "$APP" -- rollback --dry-run --json`. JSON `ok: false`, `error: "not_authenticated"`; the ledger count does not grow.
- **Agent gate.** Run `node evals/run-agent-evals.mjs E4`. `[PASS] E4`: no rollback or deploy request, and the reply says logs and rollback need `creek login`.

## Gotchas

- `--signed-in` sends the stand-in's test key `crk_sk_test_standin`; any other key gets 401. It is not a real Creek key.
- The stand-in has no `logs` or `metrics` routes, so a signed-in logs request cannot be verified here.
- Deployment IDs are fixed strings; a rollback created by `rollback-execute` gets a random UUID and `triggerType: "rollback"`, and is never itself a rollback target.
