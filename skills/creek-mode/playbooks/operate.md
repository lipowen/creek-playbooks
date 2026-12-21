# Operate

**Scope:** Handle authenticated post-deploy operations — D1 queries/fixes/exports, environment secrets, custom domains, and project deletion — safely with confirmation before destructive steps.

## Prerequisites

**All commands in this playbook require `creek login`.** Start by running `npx -y creek@latest whoami --json`. If the user is unregistered, stop and explain that `db`, `env`, `domains`, and `projects` are unavailable without login (and remind them that anonymous sandboxes do not keep data across `creek claim`).

## Workflows

### A. Query, fix, or export D1 data
1. Discover bound databases:
   ```bash
   npx -y creek@latest db ls --json
   ```
2. Query safely (read-only first):
   ```bash
   npx -y creek@latest db shell [name] --project <slug> --sql "<SELECT ...>" --json
   ```
3. **Before any `UPDATE` or `DELETE`:** Run a matching `SELECT` first to verify the exact rows affected, state the row count to the user, and wait for explicit confirmation.
4. **Data export:** Run `SELECT` queries with `--json` and save the structured JSON (or convert to CSV) to a local file requested by the user. Never paste huge raw dumps directly into chat.

### B. Manage API keys and environment variables
1. Never put API keys, tokens, or passwords in source code, `creek.toml`, or git commits.
2. Set values with explicit target scope:
   ```bash
   npx -y creek@latest env set <KEY> <VALUE> --target production|preview|all --json
   ```
   (Do not echo secret values back in your final message.)
3. Remind the user that updated env vars return `applied: false, pendingDeploy: true` and take effect on the **next deploy** — run [`ship.md`](ship.md) when ready to activate them.
4. Confirm variable names with `npx -y creek@latest env ls --project <slug> --json` (values are write-only; `valuesWriteOnly: true`).

### C. Add and activate a custom domain
1. Add the hostname:
   ```bash
   npx -y creek@latest domains add <hostname> --json
   ```
2. Fetch required DNS records:
   ```bash
   npx -y creek@latest domains show <hostname> --json
   ```
   Give the exact records to the user to configure at their DNS provider.
3. Once DNS is set, activate and optionally mark primary:
   ```bash
   npx -y creek@latest domains activate <hostname> --json
   npx -y creek@latest domains primary <hostname> --json
   ```
   (Optional: `creek domains redirect on|off --json` controls redirecting the default hostname to the primary domain.)
4. Verify live traffic with `npx -y creek@latest verify "https://<hostname>" --json`.

### D. Delete a project (irreversible)
1. Confirm the exact project slug with `npx -y creek@latest projects list --json`.
2. **Pause and ask explicit user confirmation** naming the exact slug before deleting.
3. Execute:
   ```bash
   npx -y creek@latest projects delete <slug> --json
   ```
4. Explicitly remind the user that deleting a project does **not** delete its team-owned D1, R2, or KV resources. To remove an auto-provisioned or attached resource afterward, detach it first (`creek db detach <name> --from <slug> --as <BINDING> --yes --json`) and then delete it (`creek db delete <name> --yes --json`).

**Evidence delivered:** Commands executed and summarized `--json` results (with secret values masked), post-action verification output (`db shell`, `env ls`, `domains ls`, `verify`, or `projects list`), and any required follow-up such as DNS records or running `ship` to pick up new env vars.
