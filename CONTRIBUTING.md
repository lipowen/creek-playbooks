# Contributing

Thanks for helping keep `creek-playbooks` accurate, concise, and tool-agnostic.

## Core conventions

1. **Keep one canonical `skills/` tree.** Do not duplicate skill files inside adapter directories. All tool adapters should remain thin manifests or pointers.
2. **Keep root `README.md` tool-neutral.** Present Cursor, Claude Code, Antigravity, and other Agent Skills tools equally. Put tool-specific installation flags, plugin caveats, or loader checks inside the matching `docs/adapters/<tool>.md` file.
3. **Write for all Creek users.** Do not narrow user-facing copy to workshops or specific cohorts. Keep group-session logistics inside `docs/instructor-notes.md`.
4. **Verify Creek facts against source.** Whenever you add or change a CLI command, flag, limit, error code, or platform behavior, check `solcreek/creek` `main` first and update [`skills/creek-mode/references/creek-facts.md`](skills/creek-mode/references/creek-facts.md) and [`skills/creek-mode/references/auth-matrix.md`](skills/creek-mode/references/auth-matrix.md) in the same commit.
5. **Follow the playbook contract.** Every file in `skills/creek-mode/playbooks/` must:
   - Open with a single `**Scope:** ...` line within the first 5 lines.
   - End with an `**Evidence delivered:** ...` line.
   - Mark every command requiring authentication with **(Requires `creek login`)**.
6. **Keep prose original and direct.** Write in clear, original English; agents already reply in whatever language the user writes in.
7. **Raise the version when `skills/` changes.** Set the same version in `skills/creek-mode/SKILL.md` and the three `plugin.json` files. Installed copies compare it to find updates. `validate.mjs` checks this against `origin/main`, so fetch first.

## Verify before opening a PR

Run the tool-agnostic checks locally:

```bash
node scripts/validate.mjs
node scripts/check-creek-drift.mjs
node --test evals/evidence.test.mjs evals/update-check.test.mjs
node evals/standin-self-test.mjs
```

If you changed playbook routing or rules, also re-run the affected scenarios in `evals/run-agent-evals.mjs` (see [`evals/README.md`](evals/README.md)). If you touched a tool adapter manifest, also run the check documented in the matching `docs/adapters/<tool>.md` file.
