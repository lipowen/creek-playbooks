# Using creek-playbooks in the Claude Desktop App (Code tab)

For people who do not normally use a terminal, and for anyone guiding them. If you use the `claude` command in a terminal, see [`claude-code.md`](claude-code.md).

Labels and requirements below follow the official [quickstart](https://code.claude.com/docs/en/desktop-quickstart) and [reference](https://code.claude.com/docs/en/desktop), read on 2026-12-22. The app changes often: if a button is missing, check there.

## What you need

| Item | Needed? | Notes |
|---|---|---|
| Paid Claude plan (Pro, Max, Ultra, Team, or Enterprise) | Yes | The Code tab asks free accounts to upgrade. On Team or Enterprise, an administrator can turn it off |
| macOS or Windows computer | Yes | Linux is in beta |
| [Node.js](https://nodejs.org) 18 or newer (LTS) | Yes, for Creek | The Code tab works without it, but every `npx creek` command needs it |
| `claude` command-line tool | No | The desktop app includes Claude Code |
| Git | No | Only needed for the app's Worktree feature. Save points use it when it is available |
| Creek account | Only for publishing | Try the app locally first |

## Set up once

1. **Install Node.js.** Download the **LTS** version from [nodejs.org](https://nodejs.org) and run the installer.
2. **Install the Claude desktop app.** Get it from the [quickstart page](https://code.claude.com/docs/en/desktop-quickstart), open it, and sign in. If it was already open while you installed Node.js, quit it completely and open it again.
3. **Make a new, empty folder for your app,** for example `my-first-app` inside Documents. Use one folder per app. Do not choose Desktop, Documents, or Downloads itself.
4. **Click the Code tab** at the top of the sidebar.
5. **Choose where to work,** in the row by the prompt box: pick your own computer (**Local**), then open the folder you made. Leave **Worktree** off if you see it, so your files stay in the folder you picked. Do not pick **Cloud**: it runs on another machine, without your folder or your Creek sign-in.
6. **Set the permission mode to Manual** in the same row. Claude then asks before it changes a file or runs a command.
7. **Install the playbooks.** Paste this as your message:

   > Check that Node.js 18 or newer works here. Then run `npx skills add lipowen/creek-playbooks -y -a claude-code` in this folder and tell me whether creek-mode and creek-help were installed.
8. **Start a new session in the same folder** so the playbooks load. Type `/` in the prompt box: `creek-mode` and `creek-help` should be in the list.

## Your first app

> /creek-mode Build a one-page countdown to our team dinner on 15 January. Show me a local preview and check it at phone width.

- **Claude asks for permission several times.** Each request shows the file change or command. Files in your app folder and commands starting with `npx -y creek@latest` are expected. If you do not recognize one, decline and ask "What does this do, and why do you need it?"
- **To see the app before it goes online,** ask "Show me the app here first." Claude can open it in the **Browser** pane.
- **To show Claude a problem,** drag a screenshot into the prompt box or use the **+** button.

## Publish when ready

Ask Claude to publish to Creek production. If it offers to open the browser, review the account and access yourself before connecting. If it asks you to use a terminal instead, follow these steps.

1. Click **Terminal** at the top of the session, or press `Ctrl` + `` ` ``. If there is no button, look under **View options**.
2. Paste `npx -y creek@latest login` and press Enter. On Windows, if it says running scripts is disabled, use `npx.cmd -y creek@latest login`.
3. Sign in on the browser page that opens, then return to Claude and type "done".

If the pane reports `interactive_login_unsupported`, run the same line in the computer's own terminal: **Terminal** on macOS, **PowerShell** on Windows. Never paste an API key or password into the chat. [`user-steps.md`](../../skills/creek-mode/references/user-steps.md) covers other login problems and how to enter keys.

## Come back later

Open the Code tab and pick your earlier session in the sidebar, or start a new session in the same folder and say:

> /creek-mode I want to continue with this app. Tell me where we left off and whether the link still works.

If Claude says a newer version of the playbooks is available, answer "yes" to update, then start a new session in the same folder.

To undo a change, say "Put it back the way it was before that change."

## If something goes wrong

| What you see | What to do |
|---|---|
| The Code tab asks you to upgrade | It needs a paid Claude plan |
| `403` or a sign-in error in the Code tab | Sign out and back in from the app menu |
| `npx` or `node` not found | Install Node.js, quit the desktop app completely, reopen it, and start a new session |
| `creek-mode` is not in the `/` list | Check that the session uses the folder where you installed it, then start a new session |
| Your files are not in your folder | Check that **Worktree** is off and that you picked **Local**, not **Cloud** |
| "Git is required" | Turn **Worktree** off, or install Git |
| The local link stopped working | Open the app folder and restart the local server |

## Guiding a group

- **Before the session,** have everyone finish steps 1 to 6 and confirm that `node -v` prints a version in the **Terminal** pane. Installing on the day is the slowest part.
- **Start locally.** Each person signs in only for publication. See [`instructor-notes.md`](../instructor-notes.md).
- **Run steps 7 and 8 and the sign-in once yourself** on a clean macOS and a clean Windows computer first.
