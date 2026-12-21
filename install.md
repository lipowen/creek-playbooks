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

> While `lipowen/creek-playbooks` is private, clone it first with your authenticated git account and pass the local directory path, or use Option B.

### Option B: Zero-install checkout

Clone the repository and open it directly in any agent that reads `AGENTS.md` or `CLAUDE.md`:

```bash
git clone https://github.com/lipowen/creek-playbooks.git
```

### Option C: Tool-specific adapter

Follow the matching guide if you prefer native plugin installation:

- Cursor: [`docs/adapters/cursor.md`](docs/adapters/cursor.md)
- Claude Code: [`docs/adapters/claude-code.md`](docs/adapters/claude-code.md)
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

Unregistered users can immediately deploy 60-minute sandboxes (`--sandbox`). For permanent deployments, databases, env secrets, custom domains, logs, metrics, rollbacks, or Worker outbound API calls, sign in:

```bash
npx -y creek@latest login
```

Verify auth status anytime with:

```bash
npx -y creek@latest whoami --json
```

## Uninstall

If installed via `npx skills`, run in the same directory (add `-g` for a global install):

```bash
npx skills remove creek-mode creek-help -y
npx skills list
```

Confirm neither `creek-mode` nor `creek-help` is listed. A zero-install checkout needs no removal: close or delete the folder.
