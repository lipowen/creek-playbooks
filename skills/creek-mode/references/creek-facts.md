# Creek project conventions

For commands use the [official skill](https://github.com/solcreek/creek/tree/main/skills/creek), the installed CLI's `--help --json` and [auth matrix](auth-matrix.md). Reference baseline [Creek main 8fc7d389](https://github.com/solcreek/creek/tree/8fc7d389), CLI 0.4.59. Treat browser signup as an optional capability detected by `whoami`. Older versions use [terminal login](user-steps.md).

## Cloud publishing

Require sign-in, explicit production intent and [preflight](../playbooks/ship.md) for Creek Cloud. Older clients can still offer `--sandbox`. Even a successful dry run cannot establish availability. On `sandbox_disabled` or `repo_deploy_requires_auth` do not retry via another endpoint. Never silently publish production.

## Project name

The name appears in the site's address and selects which project a release replaces. The deploy plan shows it as `config.projectName` and where it came from as `config.source`. Without a configured name Creek uses the folder name and turns every other character into a hyphen, so a folder named `我的網站` becomes `----`, which the server rejects.

A valid name has at least two characters, uses only lowercase letters, digits and hyphens, starts and ends with a letter or digit, and does not contain `-git-`. For a new app suggest a short name, use it for the folder and confirm it with the user before the first release. To fix an invalid name before that release, change it where it came from:

- `package.json`, `creek.toml` or a Wrangler config: change its name there.
- `index.html`: rename the folder if nothing depends on its path. Otherwise add this `creek.toml`, with `output = "public"` if the page is in `public/`. A file with only a name makes Creek run `npm run build` and upload `dist`.
  ```toml
  [project]
  name = "my-site"

  [build]
  command = ""
  output = "."
  ```

For deploy-only work report an invalid name as a blocker instead of editing. Never rename a published app this way: a new name creates a second project.

## Legacy links

An old sandbox URL can expire after 60 minutes. A confirmed expired preview loses its temporary contents. `creek claim` reserved only an empty project and did not migrate data or code. Use the original app folder for any new work. For an old `429 active_sandbox_limit` (3 active previews per IP), `429 rate_limited`, `403 sandbox_egress_blocked` or `403 ip_blocked` stop before retrying. Those environments blocked external Worker fetches and could block the IP for 24 hours after five violations. Use local fixtures instead.

## Production data

- Use one schema and shared routes. Prefer Creek resources or team-owned attachments. Keep secrets off the client and set `Cache-Control: no-store` on private, dynamic reads.
- A new `[resources] database = true` database is provisioned during production deploy. By default pending SQL files are **not** applied. Before publishing dependent code, agree on `[release] migrations = true` for a database bound as `DATABASE` or `DB`, or provision and attach the DB to an existing project first. Never run a migration against a nonexistent database or publish code that expects missing tables.
- For a manual migration, preview with `creek db migrate --project <slug> --dry-run --json` and apply only after local checks and authorization. Release migrations run before activation and never on a PR preview. Rolling back code leaves schema changes intact.
- For collaborative apps check the [official runtime examples](https://creek.dev/) for `db.mutate()` and `useLiveQuery` support in the chosen stack. Exercise two clients in the same room and confirm updates survive reload.

## Preview deploys and automation

- **Previews share production data:** A branch or pull request deploy runs with the project's production database, storage, and cache, and with every variable set for `all` or `preview`. Release migrations are skipped (`packages/control-plane/src/modules/deployments/deploy-job.ts:296-306`, `apps/www/content/docs/cli.mdx`). Use local sample data for unreviewed code.
- **GitHub connection:** With the Creek Deploy GitHub App connected, a push to the production branch deploys production. Other branches and pull requests get a preview when both auto-deploy and previews are on (`packages/control-plane/src/modules/github/handlers.ts:218-241`). `creek deploy --from-github --prod --project <slug> --json` deploys the latest production-branch commit remotely.
- **`CREEK_TOKEN`:** When this variable is set, even to an empty string, it replaces the saved login (`packages/cli/src/utils/config.ts`).
- **API keys:** Created in the dashboard; `creek keys create` exits with `session_required`. The dashboard form asks only for a name (`apps/dashboard/src/routes/_authenticated/api-keys.tsx`), and a key without scopes is `kind: "legacy"`: full access in every team. `creek keys self --json` shows the kind, scopes, and expiry of the key in use.

## Architecture guardrails (Creek vs raw Cloudflare)

- **Config order:** `creek.toml`, then `wrangler.jsonc` / `wrangler.json` / `wrangler.toml`, then `package.json`, then `index.html`; the first match wins (`packages/sdk/src/config/resolved-config.ts:70-110`). A wrangler-only project can deploy as it is (dry run checked on `0.4.59`).
- Adding `creek.toml` **replaces** the wrangler bindings; it does not merge them. Only `compatibility_date` and `compatibility_flags` still come from the wrangler config.
- Do **not** add bindings to a wrangler config by hand to get Creek resources — use `[resources]` or `creek db create` and `attach`.
- Do **not** run `wrangler d1 create` — team-owned databases are created with `creek db create <name>` and attached with `creek db attach`.
- Do **not** fork the app per environment — gate optional secrets on `env.MY_KEY` being present.
- Do **not** duplicate DB schemas or queries across `db.local.ts` and `db.prod.ts` — keep one shared schema and one shared routes module, splitting only thin boot files (`server/local.ts` for Node/better-sqlite3, `server/worker.ts` for Worker/D1).
