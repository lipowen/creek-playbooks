# Ship

**Scope:** Plan or publish a Creek Cloud production release **(Requires `creek login`)**. Preserve the requested target.

## Deploy-only requests

For “just deploy” or “do not touch code”, use the project's existing build and tests. Do not edit code or config, generate scripts or notes, write test data, or commit. If any required change blocks publication, explain it and stop. Report URL, deployment ID, requested checks and any blocker.

## Steps

1. **Resolve intent.** A local preview stays local. For a PR preview see [automate](automate.md) and explain its production data access first. If the user only wants an isolated shareable preview, explain that the cloud path here requires an account and offer local review. Never publish production to satisfy a preview. For a plan only, inspect files and run only read-only checks with existing access. Skip builds, sign-in, terms acceptance and writes. If a plan needs missing credentials, explain the blocker.
2. **Prepare locally.** Identify the expected app directory, including a monorepo subdirectory, and the [project name](../references/creek-facts.md#project-name). Review the actual output and [publication exclusions](../references/project-notes.md). Run the project's build, tests and relevant local behavior checks before a release. Inspect scripts for external writes first.
3. **Confirm access.** Follow [sign-in](../references/user-steps.md). Once authenticated verify the intended account, project and scope with `npx -y creek@latest doctor --auth --prod --project <slug> --json`. On first deploy explain the [terms](https://creek.dev/legal/terms) and [acceptable use](https://creek.dev/legal/acceptable-use) before accepting prompts. Never proceed through a credential error. Before a first release `project_not_found` is expected and means the name is free. If the project exists, check `productionDeploymentId` in `npx -y creek@latest projects list --json`. An empty project the user just created for this app is fine. If it already has a production deployment and nothing shows it belongs to this app, stop and ask: publishing would replace that site.
4. **Check the plan.** Run [preflight](../scripts/preflight.mjs) from the repository root, resolving the script relative to this skill. Append the app subdirectory as a positional argument if needed.
   ```bash
   node "<skill-dir>/scripts/preflight.mjs" prod "<expected-project>"
   ```
   Require exit 0. Review the target, directory, framework, findings, bindings and generated output. A blocked plan, unexpected project or private files stop publication. Fix only within scope and repeat if inputs change. For plan-only requests report the result and stop.
5. **First release and data.** Check [resource and migration order](../references/creek-facts.md#production-data) before code depends on new tables. For required secrets follow [secret entry](../references/user-steps.md#enter-a-secret-api-key-password-token). If the project does not exist yet, the user first creates an empty one there. Never publish the dependent app until the user has set the secrets and you have verified their names. Run preflight again if configuration changes. Only for pending schema changes on an existing database, follow the migration instructions in [change](change.md) step 4 once. Skip completed migrations.
6. **Publish once.** Use the same working directory and returned flags, including `--path <subdir>` if present. Run this command for a root app.
   ```bash
   npx -y creek@latest deploy --prod --yes --json
   ```
   Require `ok: true` and `proof.ok: true`. On `timeout` the server can still be working. Continue with `npx -y creek@latest deployments wait <deploymentId> --project <slug> --timeout 10m --json`. If the ID is missing, identify it with `deployments list --project <slug> --json`. On another timeout keep the same ID. On failure or cancellation report the status and follow [bug-fix](bug-fix.md) within scope. Never deploy again just to verify.
7. **Check the live URL.** Follow [verify](verify.md), including after a successful wait where no proof was returned. Record the result in the [project notes](../references/project-notes.md) except for deploy-only work.

**Evidence delivered:** Plan or exact blocker if stopped, otherwise project, deployment ID, live URL, proof or completed wait, and verification results.
