# Start

**Scope:** Assess a specific idea or build its smallest working local version.

1. Summarize the user, core action and observable success criterion. Clarify only a choice that would force a rewrite.
2. **Feasibility only** — Identify what can run locally, what needs a Creek account to publish, and what needs an external service, credentials or persistent storage. Explain any unknowns and stop without creating files, building or signing in.
3. Build in the [app folder](../references/project-notes.md) with the project's existing framework or a small static page. Use auto-detection when possible. Give a new app folder a valid [project name](../references/creek-facts.md#project-name). Add `creek.toml` only for required settings. For storage and triggers consult [Creek conventions](../references/creek-facts.md). Keep secrets outside the code and use clearly labeled synthetic data for local demos.
4. Test locally and make a save point. Show how to open the app. A local link works only while its server is running. For a form, verify a submission survives reload. For shared live updates, check two clients.
5. If the user requested publication, continue to [ship](ship.md) **(Requires `creek login`)**. Preserve the working local version while waiting for sign-in. Never downgrade a requested working integration to a mock without explaining the gap.

**Evidence delivered:** Capability assessment alone for feasibility, otherwise app folder, local result and any outstanding dependencies. Include the verified URL for requested releases.
