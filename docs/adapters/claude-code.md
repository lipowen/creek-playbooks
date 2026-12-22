# Using creek-playbooks in Claude Code

Using the Claude desktop app instead of a terminal? Follow [`claude-code-desktop.md`](claude-code-desktop.md).

Claude Code uses the canonical `skills/` directory through [`CLAUDE.md`](../../CLAUDE.md), [`.claude-plugin/plugin.json`](../../.claude-plugin/plugin.json), and [`.claude-plugin/marketplace.json`](../../.claude-plugin/marketplace.json).

## Option 1: Open the folder (no install)

Good for reading or trying the playbooks. To build an app, install them into the app's own folder instead ([quickstart](../quickstart.md)).

Clone `lipowen/creek-playbooks` and launch Claude Code inside it. [`CLAUDE.md`](../../CLAUDE.md) points directly to [`AGENTS.md`](../../AGENTS.md) and [`skills/creek-mode/SKILL.md`](../../skills/creek-mode/SKILL.md).

## Option 2: Load as a Claude Code plugin

- **Single session (local checkout):**
  ```bash
  claude --plugin-dir /path/to/creek-playbooks
  ```
- **Marketplace catalog:** [`.claude-plugin/marketplace.json`](../../.claude-plugin/marketplace.json) declares `creek-playbooks` at source `./`. Run `/plugin marketplace add lipowen/creek-playbooks`, or point it at a local clone (also works with `npx skills add lipowen/creek-playbooks`).

Claude Code leaves automatic updates off for most marketplaces that you add yourself. Turn them on under **Marketplaces** in `/plugin`, or follow the [update steps](../../install.md#update).

## Local verification

```bash
node scripts/validate.mjs
claude --plugin-dir . -p "What skills are available from creek-playbooks?"
```
