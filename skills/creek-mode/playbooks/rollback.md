# Rollback

**Scope:** Restore the previous active production deployment immediately when a live release breaks, confirm recovery, then hand off root-cause debugging to `bug-fix`.

## Steps

1. **Confirm prerequisites (Requires `creek login` and at least two active production deploys).** Run `npx -y creek@latest whoami --json`.
   - Unregistered sandboxes cannot roll back and have no deployment history. Explain this plainly and move to [`bug-fix.md`](bug-fix.md) to fix and redeploy (watching the 3-sandbox/IP cap).
2. **List recent deployments.** Run:
   ```bash
   npx -y creek@latest deployments list --project <slug> --json
   ```
   (Always include the `list` subcommand — on CLI `0.4.59`, `creek deployments --project <slug>` can misparse `<slug>` as an unknown subcommand.)
   Identify the broken current production deployment ID and the target previous `active` deployment ID.
3. **Preview the rollback.** Run:
   ```bash
   npx -y creek@latest rollback [deployment-id] --dry-run --json
   ```
   Verify `wouldExecute: true`, `currentDeploymentId`, and `targetDeploymentId`. If there is no previous active deployment, stop and route to [`bug-fix.md`](bug-fix.md).
4. **Execute the rollback.** Run:
   ```bash
   npx -y creek@latest rollback [deployment-id] --message "<short reason>" --json
   ```
   Never pass `--to` on Creek Cloud — `--to` is only for self-hosted `--host` targets.
5. **Confirm recovery on the live URL.** Run `npx -y creek@latest verify "<URL>" --json` and re-run the project's check script to verify traffic is healthy again.
6. **Hand off investigation.** Once production is stable, open [`bug-fix.md`](bug-fix.md) with the broken `deploymentId` (where `creek logs --deployment <id> --errors --json` can inspect what failed).

**Evidence delivered:** Previous and restored deployment IDs, `creek rollback --json` output, post-rollback `creek verify` / check-script result confirming recovery, and the broken `deploymentId` queued for `bug-fix`.
