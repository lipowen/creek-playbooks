# Promote

**Scope:** Graduate an unregistered sandbox app into a permanent production Creek project without losing track of the project slug, bindings, or secrets.

## Steps

1. **Authenticate and verify production scopes (Requires `creek login`).** Run `npx -y creek@latest whoami --json`. If unregistered, instruct the user to run `npx -y creek@latest login`. Once signed in, confirm deploy permissions without deploying:
   ```bash
   npx -y creek@latest doctor --auth --prod --json
   ```
2. **Reserve the project name (optional `claim`) and align config.**
   - State upfront that `creek claim <sandboxId> [--name <slug>]` reserves an **empty project only** — it does **not** promote the sandbox deployment and does **not** transfer ephemeral sandbox D1 data.
   - If reserving an active sandbox's project name, run:
     ```bash
     npx -y creek@latest claim <sandboxId> [--name <slug>] --json
     ```
     (There is no `--prod` flag on `creek claim`.)
   - Confirm `creek.toml` `[project].name` (or `wrangler.*` / `package.json` `name`) matches the claimed project slug so the subsequent production deploy targets that project instead of creating a separate orphan.
3. **Provision persistent team-owned resources and run migrations (Requires `creek login`).**
   - If `creek.toml` declares `[resources] database = true`, `creek deploy --prod` auto-provisions and attaches a team D1 named `creek-<uuid-hex>` (not the project slug), **but does not auto-apply `migrations/*.sql`** — run `creek db migrate` explicitly after the DB exists.
   - To create/name and attach team-owned resources upfront (both commands are idempotent):
     ```bash
     npx -y creek@latest db create <name> --json
     npx -y creek@latest db attach <name> --to <slug> --as DB --json
     ```
     (Use `--as DATABASE` if your code reads `env.DATABASE`; same pattern with `creek storage` / `STORAGE` and `creek cache` / `KV`.)
   - Apply schema migrations:
     ```bash
     npx -y creek@latest db migrate --project <slug> --dry-run --json
     npx -y creek@latest db migrate --project <slug> --json
     ```
     (There is no top-level `creek migrate` command; run `creek db seed` if starter rows are needed.)
4. **Unlock production-only capabilities (Requires `creek login`).** Set required API keys or secrets with:
   ```bash
   npx -y creek@latest env set <KEY> <VALUE> --target production --json
   ```
   Never commit secrets or echo secret values in replies. Re-enable any features that were deferred or mocked for anonymous sandbox (Worker-side outbound external API calls, Workers AI, Cron, or Queue).
5. **Deploy to production and verify.** Hand off to [`ship.md`](ship.md) (`--prod --yes --json`), then [`verify.md`](verify.md). Point to [`operate.md`](operate.md) if the user wants to bind a custom domain next.

**Evidence delivered:** `whoami` and `doctor --auth --prod` results, reserved project slug and matching `creek.toml` name, resource creation/attachment and `db migrate` output, masked `env ls` summary, and the permanent production URL with `proof` and `verify` results.
