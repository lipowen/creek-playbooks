---
name: creek-mode
description: >-
  Guide Creek app work from a local prototype to an authenticated release.
  Use for planning, building, migrating, deploying, verifying, changing,
  debugging, tuning, security checks, resuming, rolling back or operating a Creek project.
metadata:
  version: "0.4.0"
---

# Creek Mode

Respond in the user's language. Preserve commands, flags, paths, JSON keys, error codes and variable names.

## First command

Before looking at the project, run `node <folder of this file>/scripts/update-check.mjs` on its own, once per conversation. It asks GitHub at most once a day and leaves the project alone.

- **No output, an error or a declined command:** continue with the request and do not mention the check.
- **A newer version:** finish the request first, then end the reply with one sentence that names both versions and asks whether to update. Only after a yes, run the printed `commands` in the printed `folder` (or follow `docs`), then ask the user to start a new conversation.

## Decide the scope first

- **Unrelated** — Skip this skill outside Creek software, including translating the word “creek”.
- **Prompt** — Use [creek-help](../creek-help/SKILL.md) for wording, examples, platform concepts (“what is a sandbox?”), account questions, sign-in instructions or “what did you just do?”. Never act on an example prompt.
- **Task** — In a Creek project the user may omit “Creek”. Route a specific feasibility question, plan, audit or error explanation to the relevant playbook in **read-only** mode. Do not edit, build, sign in, deploy or change remote state. A vague idea goes to discovery.
- **Connect an account** — For a request to actually sign up or sign in, use [user steps](references/user-steps.md) and stop after rechecking identity unless the user also requested more work.
- For action requests carry the original scope through every handoff. A build, edit, fix, preview, measurement or sign-in alone authorizes no release. Only a request to publish to production or make a site permanently live authorizes production. Clarify an ambiguous target before publishing. Never silently substitute production, a branch preview or an anonymous sandbox.

## Operating rules

1. **Start locally.** Use the app's own folder and [save points](references/project-notes.md) for edits. Test the requested behavior. Stop here for local work. For deploy-only work follow [ship](playbooks/ship.md) without editing.
2. **Authenticate at the cloud boundary.** Before an account operation run `npx -y creek@latest whoami --json`. Follow [sign-in and resumption](references/user-steps.md) for `not_authenticated`. On other auth failures stop and use the [auth matrix](references/auth-matrix.md). Never ask for credentials in chat. Sign-in permits only the originally requested operation.
3. **Use Creek conventions.** The [official Creek skill](https://github.com/solcreek/creek/tree/main/skills/creek) and installed CLI help describe commands. Read [project conventions](references/creek-facts.md) for configuration, data or runtime questions. On `sandbox_disabled` stop without retries. The presence of a CLI flag never establishes cloud availability.
4. **Verify the result.** Follow [verify](playbooks/verify.md) for the requested behavior. Always check a published change on the actual URL. Never weaken a check to claim completion. Record the project and link when appropriate. Report what works, where to try it, what remains unverified and any user action in plain language.

## Intent routing

Open only the matching playbook. Prefer a requested emergency recovery first, then a specific task. A request to deploy without code changes always goes to ship.

| Intent | Playbook |
|---|---|
| Vague idea, guide me step by step | [`playbooks/discover.md`](playbooks/discover.md) |
| Build a first version or assess the feasibility of a specific idea | [`playbooks/start.md`](playbooks/start.md) |
| Move an existing repository from another platform | [`playbooks/migrate-to-creek.md`](playbooks/migrate-to-creek.md) |
| Continue an earlier project, find a lost link, switch computer, or an earlier link that no longer opens | [`playbooks/resume.md`](playbooks/resume.md) |
| Compare design or interaction options locally | [`playbooks/prototype.md`](playbooks/prototype.md) |
| Publish, first permanent release, deploy-only, preview-only request or deployment plan | [`playbooks/ship.md`](playbooks/ship.md) |
| GitHub push, CI/CD, pull request previews | [`playbooks/automate.md`](playbooks/automate.md) |
| Check a URL or mobile layout, verify behavior or review before sharing | [`playbooks/verify.md`](playbooks/verify.md) |
| Edit an existing app, undo an edit or change its schema | [`playbooks/change.md`](playbooks/change.md) |
| Failed deployment, unexpected behavior, app error or an error code such as `sandbox_egress_blocked` | [`playbooks/bug-fix.md`](playbooks/bug-fix.md) |
| Measure or improve speed | [`playbooks/perf.md`](playbooks/perf.md) |
| Restore production immediately | [`playbooks/rollback.md`](playbooks/rollback.md) |
| Manage stored records, exports, domains, environment variables (add, change or remove) or projects | [`playbooks/operate.md`](playbooks/operate.md) |
| Review an app for security holes, leaked keys or exposed private data | [`playbooks/security.md`](playbooks/security.md) |
