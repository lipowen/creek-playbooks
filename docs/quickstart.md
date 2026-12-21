# Quickstart

`creek-playbooks` works for all Creek users — whether you already have an account or want to try Creek without signing up first.

## Requirements

- **Node.js 18+** (so `npx -y creek@latest` can run without a global install)
- One of: **Cursor**, **Claude Code**, or **Antigravity**

## 0. First time? Set up your computer

Skip this section if you already use Node.js and an AI coding tool.

1. **Install Node.js.** Go to [nodejs.org](https://nodejs.org), download the version marked **LTS**, and run the installer.
2. **Check that it worked.** Open a terminal (on macOS: the **Terminal** app; on Windows: **PowerShell**), type `node -v`, and press Enter. You should see `v18` or a higher number.
3. **Install one AI coding tool:** Cursor, Claude Code, or Antigravity. The matching page under [`adapters/`](adapters/) covers that tool.
4. **Get this playbooks folder.** The repository is private for now, so ask its owner to add your GitHub account first (or to send you the folder as a ZIP). With access and git, run `git clone https://github.com/lipowen/creek-playbooks.git`. With access but without git, open the repository page on GitHub, click **Code → Download ZIP**, and unzip it.
5. **Open the folder in your AI coding tool**, then continue with step 2 below.

## 1. Open or install the playbooks

- **Fastest (no install):** Clone this repository and open the folder in Cursor, Claude Code, or Antigravity. [`AGENTS.md`](../AGENTS.md) and [`CLAUDE.md`](../CLAUDE.md) wire everything up automatically.
- **Tool-specific install:** Follow [`adapters/cursor.md`](adapters/cursor.md), [`adapters/claude-code.md`](adapters/claude-code.md), or [`adapters/antigravity.md`](adapters/antigravity.md).

## 2. Start in plain language

You do not need to memorize commands. Tell your agent what you want to build, verify, fix, or change in your own language (the agent replies in the same language you use).

Examples:

- Unregistered tryout:
  > Build a simple countdown timer and team picker page. Deploy it to Creek and verify it works on a phone.
- Asking before building:
  > Can Creek run an app with a form and image uploads without signing up first?
- Need prompt ideas:
  > Show me example prompts for building and checking a Creek app.

## 3. Understand unregistered vs registered

In short: without an account, your app gets a free link that disappears after 60 minutes, along with anything typed into it. Sign up when the app has to stay online, keep real data, or talk to other online services. [`sandbox-and-account.md`](../skills/creek-help/references/sandbox-and-account.md) explains this in plain language, including when to sign up and why to keep your project folder safe.

Your agent checks `npx -y creek@latest whoami --json` automatically:

- **Unregistered (anonymous sandbox):**
  - Free 60-minute preview URL (`--sandbox`), no account required.
  - Supports static apps, Workers, and up to **1 D1 + 1 R2 + 1 KV** (max 3 resources total).
  - Hard limits: max **3 active sandboxes per IP**, `5/hr` CLI deploys (`15/hr` verified agents), no user secrets/env vars, no Cron/Queue/Workers AI, and **no outbound network calls from the Worker** (5 blocked calls ban the IP for 24 hours).
  - `creek claim <sandboxId> [--name <slug>]` reserves an **empty project only** — it does **not** promote the sandbox deploy or carry over sandbox D1 data.
- **Registered (`creek login`):**
  - Permanent production deploys (`--prod`), custom domains, secrets (`creek env`), persistent team databases (`creek db`), `logs`, `metrics`, `rollback`, and outbound external API access.

To upgrade from an unregistered tryout, run `npx -y creek@latest login`, reserve a project name with `creek claim <sandboxId> [--name <slug>]` if desired, and then deploy fresh with `creek deploy --prod --json`.
