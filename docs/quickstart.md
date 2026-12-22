# Quickstart

Build and test your app locally before signing up. You need a Creek account to publish it.

## Requirements

- **Node.js 18+** (so `npx -y creek@latest` can run without a global install)
- An agent that supports Agent Skills or reads `AGENTS.md`

## 0. First time? Set up your computer

Skip this section if you already use Node.js and an AI coding tool.

1. **Install Node.js.** Go to [nodejs.org](https://nodejs.org), download the version marked **LTS**, and run the installer.
2. **Check that it worked.** Open a terminal (on macOS: the **Terminal** app; on Windows: **PowerShell**), type `node -v`, and press Enter. You should see `v18` or a higher number.
3. **Install one AI coding tool:** Cursor, Claude Code, or Antigravity. The matching page under [`adapters/`](adapters/) covers that tool. If you do not normally use a terminal, use the Claude desktop app and follow [its step-by-step guide](adapters/claude-code-desktop.md) instead of the rest of this section.
4. **Get this playbooks folder.** With git, run `git clone https://github.com/lipowen/creek-playbooks.git`. Without git, open the [repository page](https://github.com/lipowen/creek-playbooks), click **Code → Download ZIP**, and unzip it.
5. **Open the folder in your AI coding tool**, then continue with step 2 below.

## 1. Open or install the playbooks

- **Recommended for a new app: install into its own folder.** Create an empty folder for your app, open a terminal in it, and run the command for your tool:

  ```bash
  npx skills add lipowen/creek-playbooks -y -a claude-code   # or: -a cursor, -a antigravity
  ```

  Then open that folder in your AI coding tool. Your app files stay in their own folder, and the playbooks only apply inside it.
- **Only looking around (no install):** Do not build your app inside this repository. To read or try the playbooks, clone this repository and open the folder in Cursor, Claude Code, or Antigravity. [`AGENTS.md`](../AGENTS.md) and [`CLAUDE.md`](../CLAUDE.md) wire everything up automatically.
- **Tool-specific install:** Follow [`adapters/cursor.md`](adapters/cursor.md), [`adapters/claude-code.md`](adapters/claude-code.md), [`adapters/claude-code-desktop.md`](adapters/claude-code-desktop.md), or [`adapters/antigravity.md`](adapters/antigravity.md).

## 2. Start in plain language

You do not need to memorize commands. Tell your agent what you want to build, verify, fix, or change in your own language (the agent replies in the same language you use).

Examples:

- Local tryout:
  > Build a simple countdown timer and team picker page. Show me a local preview and check that it works on a phone. Do not publish yet.
- Asking before building:
  > Can Creek run an app with a form and image uploads without signing up first?
- Need prompt ideas:
  > Show me example prompts for building and checking a Creek app.

Mentioning "Creek" in your request is the most reliable way to get the Creek steps. If your agent does not follow them, start your message with `/creek-mode` (Claude Code), for example:

> /creek-mode Build an event sign-up form that saves name and email.

## 3. Publish when ready

Your local demo needs no account. Keep the folder and restart its dev server to return later.

> Publish this project to Creek production. Help me sign up if needed, then verify the real URL.

For a first release, the agent checks your CLI sign-in. On a supported local desktop, it can open a browser with your agreement. Choose **Sign up** or sign in, review the account and permissions, then approve the connection you started. Otherwise follow the [terminal instructions](../skills/creek-mode/references/user-steps.md). Never paste a password or token into chat.

The agent checks the connection in the same environment, confirms the intended project and runs a deployment plan. Only a requested production release goes live. For private tests keep using local data. [Branch previews](../skills/creek-help/references/how-creek-works.md) share production resources.

To get a newer version, say yes when your agent offers one, or follow the [update steps](../install.md#update).

## 4. Remove the playbooks when you are done

The playbooks only affect the folder they are installed in, but you can remove them once you no longer build Creek apps:

- **Installed with `npx skills add`:** run this in the same folder (add `-g` if you installed globally):

  ```bash
  npx skills remove creek-mode creek-help -y
  ```

  Run `npx skills list` afterwards; it should no longer list `creek-mode` or `creek-help`. Your app files are not touched.
- **Opened the cloned folder:** nothing is installed. Close the folder, or delete it if you no longer need it.
