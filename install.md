# Install creek-playbooks

Agent-executable installation guide for adding `creek-playbooks` to your workspace or coding agent. Execute each step in order and verify before moving on.

**Done when:** Node.js 18+ and `creek` CLI respond cleanly, and `creek-mode` / `creek-help` are available to your agent.

## Checklist

- [ ] Verify Node.js 18+ and Creek CLI
- [ ] Install or load `creek-playbooks`
- [ ] Verify skills are visible
- [ ] Optional: sign in with `creek login`

## Step 1: Verify Node.js and Creek CLI

Check Node.js version (`>= 18` required):

```bash
node --version
```

Check Creek CLI without requiring a global install:

```bash
npx -y creek@latest --version
```

## Step 2: Install `creek-playbooks`

### Option A: Universal Agent Skills installer

Supports tools compatible with the [Agent Skills](https://agentskills.io) standard (Cursor, Claude Code, Copilot, Windsurf, Cline, Gemini CLI, OpenCode, and more):

```bash
npx skills add lipowen/creek-playbooks
```

### Option B: Zero-install checkout

Clone the repository and open it directly in any agent that reads `AGENTS.md` or `CLAUDE.md`:

```bash
git clone https://github.com/lipowen/creek-playbooks.git
```

### Option C: Tool-specific adapter

Follow the matching guide if you prefer native plugin installation:

- Cursor: [`docs/adapters/cursor.md`](docs/adapters/cursor.md)
- Claude Code: [`docs/adapters/claude-code.md`](docs/adapters/claude-code.md)
- Claude desktop app (Code tab): [`docs/adapters/claude-code-desktop.md`](docs/adapters/claude-code-desktop.md)
- Antigravity: [`docs/adapters/antigravity.md`](docs/adapters/antigravity.md)
- Other agents: [`docs/adapters/other-agents.md`](docs/adapters/other-agents.md)

## Step 3: Verify installation

If installed via `npx skills`:

```bash
npx skills list
```

Confirm both `creek-mode` and `creek-help` are listed. If using a local checkout directly, run:

```bash
node scripts/validate.mjs
```

Restart or reload your agent session if newly installed skills do not appear right away.

## Step 4 (Optional): Authenticate with Creek

Local development needs no account. To publish or manage a Creek project, follow the [browser or terminal sign-in guide](skills/creek-mode/references/user-steps.md). The terminal command is:

```bash
npx -y creek@latest login
```

Verify auth status anytime with:

```bash
npx -y creek@latest whoami --json
```

## Update

Once a day `creek-mode` checks GitHub for a newer version and offers it at the end of a task. It updates only after you agree. The request contains no project details. Your agent may ask permission to run `update-check.mjs`. Declining does not affect your task. Set `CREEK_PLAYBOOKS_NO_UPDATE_CHECK=1` to turn it off.

Versions before 0.4.0 have no reminder, so update them once by hand:

| Installed with | Update |
|---|---|
| `npx skills add` | In the same folder: `npx skills update creek-mode creek-help -p -y`. For a global install use `-g` instead of `-p`. To only look, use `npx skills check` with the same names and `-p` or `-g` |
| Claude Code marketplace | `claude plugin marketplace update creek-playbooks`, then `claude plugin update creek-playbooks@creek-playbooks` |
| A cloned folder | `git pull` in that folder |
| Anything else | Install again the same way |

Then start a new conversation so your agent loads the new version.

## Uninstall

If installed via `npx skills`, run in the same directory (add `-g` for a global install):

```bash
npx skills remove creek-mode creek-help -y
npx skills list
```

Confirm neither `creek-mode` nor `creek-help` is listed. A zero-install checkout needs no removal: close or delete the folder.
