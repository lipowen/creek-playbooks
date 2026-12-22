# Project Folder, Notes, and Save Points

How to keep an app findable the next day and undoable after a bad change.

## Use the app's own folder

Before creating files, check where you are. If the open folder is the `creek-playbooks` repository (it has `skills/creek-mode/`), the home folder, Desktop, Documents, or Downloads, do not build there. Create or ask for a separate folder for the app and tell the user its full path.

## `CREEK-NOTES.md`

Create it in the app folder after the first successful deploy, and update it after each deploy or rollback. Skip it when the user declines, only asked for a deploy, or the repository already has a place for this. Write it in the user's language. Keep it under 20 lines, and never include secrets or personal data.

```markdown
# <App name>
- What it does: <one line>
- Link: <URL> (describe the environment)
- Project: <slug>
- Last working version: <save point id and one-line description>
- Next idea: <one line, or none>
```

## Keep private files out of the public site

A plain HTML app with no build step deploys **the whole folder**, including `.claude/`, notes, and scripts. Creek skips `.env`, `.env.local`, `.env.production`, `.git`, and `node_modules`, but not those. Before deploying such an app, put this in `.assetsignore` at the folder root (add any other file that visitors should not see). Rules follow gitignore. Preflight also stops on any file under `scripts/` that no page loads. Exclude it, or add a rule such as `!scripts/lang/zh.js` only after checking that visitors may see it:

```text
.assetsignore
.agents/
.claude/
.creek/
.cursor/
.env*
CLAUDE.md
AGENTS.md
CREEK-NOTES.md
scripts/check-live.mjs
skills-lock.json
```

Review `scripts/` file by file. Exclude private tooling by its exact path and keep browser assets such as `scripts/app.js` and their imports public. Check the built site with those exclusions applied. [`preflight.mjs`](../scripts/preflight.mjs) blocks known private files, including `scripts/check-live.mjs`. Review the rest of the output manually.

## Save points

A save point is a local git commit. Call it a "save point" when talking to a non-developer.

**When:** after the first version works, and before every edit to a working app.

**Where:**

- **The folder is already a git repository with its own history:** do not add commits or switch branches unless asked. Note the current commit and whether there are uncommitted changes, so your edit can be separated from the user's work.
- **No git repository yet, and the folder holds only this app:** run `git init`, make sure `.gitignore` lists `node_modules`, `.creek`, and `.env*`, check that no secret is staged, then commit:
  ```bash
  git add -A
  git -c user.name="Creek save point" -c user.email="save@localhost" commit -m "save: <what works now>"
  ```
- **Git is missing:** on macOS check with `xcode-select -p` first, because calling `git` without the developer tools opens an install dialog. Do not make a beginner install git for this. Copy the folder, without `node_modules`, to a sibling named `<app>-save-<date-time>`.

## Undo

1. Say which save point you will return to and which later changes will disappear, then get a yes. Skip the question when the user has just asked to undo your last edit.
2. Save the current state first, so the undo can itself be undone.
3. Restore the files:
   ```bash
   git restore --source=<save-point-id> --staged --worktree -- .
   ```
   Then commit it as a new save point. Never use `git reset --hard` or `git clean`.
   In a repository with the user's own history, revert only the edits you made.
4. Build and test the restored files locally. If the user requested live recovery, verify the restored live URL. Use [`ship.md`](../playbooks/ship.md) only if a new release is still needed and authorized.

Undo covers files only. Rows already saved in a database, and database structure changes, are not undone. If the user requests a live restore, use [`rollback.md`](../playbooks/rollback.md) first.
