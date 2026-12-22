# Operate

**Scope:** Handle authenticated post-deploy operations — D1 queries/fixes/exports, environment secrets, custom domains, and project deletion — safely with confirmation before destructive steps.

## Prerequisites

**All cloud commands require `creek login`.** Check the [active identity](../references/auth-matrix.md), intended project and permissions first. Use the [sign-in steps](../references/user-steps.md) when needed.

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
2. Have the user enter secret values themselves in the Creek dashboard ([steps](../references/user-steps.md)). For values that are not secret, set them with an explicit target scope:
   ```bash
   npx -y creek@latest env set <KEY> <VALUE> --target production|preview|all --json
   ```
   Use `production` for anything that branch previews must not see. The default, `all`, includes previews.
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
3. Explain that team-owned D1, R2 and KV resources survive project deletion. Leave them alone by default. If the user also wants them deleted, get separate approval for each named resource, but do **not** detach anything yet. Deleting the project removes its attachments. If a resource is detached and the project deletion then fails, the next deploy can connect the live app to a new, empty database.
4. Delete the confirmed project and verify its absence with `projects list --json`. If deletion fails, stop and report the error. Leave its resources attached.
   ```bash
   npx -y creek@latest projects delete <slug> --json
   ```
5. Only after verified project deletion, delete the approved resources. For D1 run `creek db delete <name> --dry-run --json` first. If `bindings` is not empty, another project still uses the resource. Stop and report it. Never detach it from that project to finish the cleanup. Otherwise run `creek db delete <name> --yes --json` and verify the result.

**Evidence delivered:** Commands executed and summarized `--json` results (with secret values masked), post-action verification output (`db shell`, `env ls`, `domains ls`, `verify`, or `projects list`), and any required follow-up such as DNS records or running `ship` to pick up new env vars.
