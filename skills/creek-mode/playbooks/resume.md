# Resume

**Scope:** Recover context, locate earlier work and resume the requested step without losing changes or publishing unexpectedly.

1. Look in the open project for `CREEK-NOTES.md`, existing project docs, `creek.toml`, `wrangler.*`, `package.json` or `index.html`. Read recent save points. If the folder is missing, ask where it lives. Do not search the entire computer or rebuild from scratch.
2. Check a known public link once with `npx -y creek@latest verify "<URL>" --json`. Check expected content before declaring success. For a missing project link use `npx -y creek@latest projects list --json` **(Requires `creek login`)** only when account lookup is requested. Check the matching slug.
3. A local server may just need restarting. For an explicitly expired legacy sandbox see [legacy links](../references/creek-facts.md#legacy-links). A different `410`, wrong page or `5xx` needs [diagnosis](bug-fix.md). Do not infer lost production data from a broken link. If the user only says yesterday's site will not open, find out whether the link was local, temporary or live before explaining the cause.
4. For interrupted sign-in recheck `whoami --json` in the same environment. Confirm the original project, current changes and outstanding authorized step. Resume it without repeating completed writes. For a pending release look up the deployment ID before attempting any new publish.
5. Explain what remains in the folder and what the link shows. Continue locally, use [change](change.md) for an edit, or [ship](ship.md) for an explicit publication request. If the user already chose, do not ask again.

For handoff, transfer the app folder excluding `node_modules`, `.creek`, `.env*`, private exports and credentials. Install dependencies on the destination. Each person uses their own account.

**Evidence delivered:** Folder, last verified state, link status where applicable, next action and any remaining blocker.
