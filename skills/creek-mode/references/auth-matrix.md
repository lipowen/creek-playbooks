# Creek CLI Auth Matrix

Use `npx -y creek@latest whoami --json` to detect whether the user is authenticated before choosing commands.

Only `not_authenticated` (exit 1) establishes an anonymous session. Stop on `session_expired`, `key_unusable`, API mismatch or malformed output. A signed-in user can still request a sandbox. Never infer production intent solely from login (`packages/cli/src/commands/whoami.ts:30-132`, `deploy.ts:784-795`).

| Command | Works unregistered? | Notes |
|---|---|---|
| `creek whoami --json` | Yes | Reports active auth state and token source |
| `creek deploy --sandbox --dry-run --json` | Yes | Also allowed when signed in. Require `wouldDeploy: true` and confirm the target |
| `creek deploy --prod --dry-run --json` | **No** | Requires login and production intent |
| `creek deploy --sandbox --json` | Yes | 60-min preview, max 3 active/IP, 5/hr (15/hr verified agent), no outbound Worker fetches |
| `creek deploy --prod --json` | **No** | Requires `creek login` |
| `creek verify <url> --json` | Yes | `GET` check with optional single `--contains <needle>` |
| `creek status <sandboxId> --json` | Yes | Single sandbox status lookup works without login |
| `creek status [--project <slug>] --json` | **No** | Project status lookup requires `creek login` |
| `creek doctor --json` | Yes | Local static rule check (can report green falsely) |
| `creek doctor --auth [--prod] --json` | Yes (reports unauth) | Validates token format, session, scopes, and project access |
| `creek doctor --last --json` | **No** | Fetches failed deploy build log; requires `creek login` |
| `creek dev` | Yes | Local server; API proxy can return 502 if worker fails to start |
| `creek init` | Yes | Creates `creek.toml` locally |
| `creek claim <sandboxId> [--name <slug>]` | **No** | Reserves an empty project only; does not transfer sandbox deploy or D1 data |
| `creek logs` | **No** | Worker logs only (edge-cached hits excluded); NDJSON with `--json` |
| `creek metrics` | **No** | Request/worker/error counts (no p50/p99 latency) |
| `creek deployments list --project <slug>` / `deployments logs <id>` | **No** | Include `list` subcommand on `0.4.59`; bare `deployments --project <slug>` can fail `unknown_command` |
| `creek rollback [deployment-id]` | **No** | Needs 2+ prod deploys; supports `--dry-run`; never use `--to` on Creek Cloud |
| `creek db ls\|create\|attach\|detach\|rename\|delete\|shell\|migrate\|seed` | **No** | Team-owned D1 management; no top-level `creek migrate` exists |
| `creek env set\|ls\|rm` | **No** | Values apply on the next deploy; supports `--target production\|preview\|all` |
| `creek domains ls\|add\|show\|activate\|primary\|redirect` | **No** | Custom domain provisioning and DNS verification |
| `creek projects list\|delete` | **No** | `delete` leaves team-owned D1/R2/KV intact |
| `creek storage` / `creek cache` / `creek queue` | **No** | Account resource management |
| Billing / usage | N/A | No CLI command exists |

When an unregistered user needs any **No** command above, explain clearly why `creek login` is required and provide the closest unregistered alternative if one exists (for example: local inspection + `creek deploy --sandbox` instead of `creek db shell`, or direct `curl` timing instead of `creek metrics`).
