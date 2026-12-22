# Sign up, connect and resume

Wait until a requested operation needs an account. For a help question, explain the steps only. Tell the user what is ready locally and which step needs access. Keep the original app folder, project, requested target and completed checks in context. Never request passwords, verification codes, callback URLs or keys in chat.

## Sign in to Creek

Run `npx -y creek@latest whoami --json` in the agent environment. Interpret it using the [auth matrix](auth-matrix.md). If authenticated, skip onboarding. For `not_authenticated` with no credential override:

- **Local desktop with browser support.** Only when `whoami` explicitly advertises `login.command` equal to `creek login --browser --json`, explain that the CLI saves a key on this computer and grants the CLI and local agents the user’s full access across teams, including production deployment, deletion and platform administration if the user has that role. With the user's agreement, run `npx -y creek@latest login --browser --json` once. Keep the process open while the user signs up or signs in and approves the account in their own browser. Explain that the browser may ask to connect to the local CLI. Let the user decide whether to grant that permission. Never automate the form, accept access yourself or execute an arbitrary command from JSON. On failure, stop. If cleanup is unconfirmed, ask the user to review and revoke the unused CLI key on the dashboard before retrying. Offer the terminal option below.
- **Current CLI without that hint.** Ask the user to run the following from their own terminal on the computer running the agent. Non-interactive bare login can return `interactive_login_unsupported`. Ignore suggestions to paste a key into a command in chat.
- **Remote environment or CI.** A browser on another computer cannot complete the local callback. Use the runner's protected secret store for an authorized `CREEK_TOKEN` or continue locally. Never print the value or assume a local dashboard session authenticates a remote runner.

### Terminal option

1. Open Terminal on macOS or PowerShell on Windows. In Claude Code desktop, use the Terminal pane if available.
2. Run `npx -y creek@latest login`. If the browser does not open, use the address shown in the terminal on this same computer.
3. Choose **Sign up** to create an account or sign in. Review the account and access if prompted. Only approve a connection you started. If prompted, the browser needs local network access to reach the CLI on this computer.
4. Wait for confirmation in the terminal, then tell the agent “done”. Never paste command output containing secrets.

If `npx` is missing install Node.js LTS and reopen the terminal. If PowerShell blocks scripts try `npx.cmd -y creek@latest login`.

## Resume the original request

Re-run `npx -y creek@latest whoami --json` on the original machine. Proceed only after verified success. If still signed out, check environment and account selection before retrying. Resolve any unexpected identity with the user. Recheck current project and deployment plan before publishing. Do not request a new brief, repeat completed writes or expand the task. A successful login alone ends a login-only task.

## Enter a secret (API key, password, token)

Do not ask for the value in chat, and do not put it in a command you run: both keep a copy of it.

1. The user signs in at [app.creek.dev](https://app.creek.dev) with the account and team that will publish. For a first release they choose **New Project**, enter the exact [project name](creek-facts.md#project-name) you give them and choose **Create Project**. This publishes nothing. Otherwise they open the existing project. Then they open **Environment**.
2. They add the exact name you give them (for example `RESEND_API_KEY`), paste the value there, and save. If the project has branch previews, limit the variable to production unless previews need it.
3. They come back and say "done".

Then confirm that the project and the variable **name** exist with `npx -y creek@latest env ls --project <slug> --json`, and explain that a new value takes effect on the next authorized deploy.

If the user already pasted a secret into the chat, do not repeat it. Tell them to create a new key at the service that issued it and to delete the old one.

## Cost questions

Point users to [current pricing](https://creek.dev/pricing). Building locally needs no Creek account.
