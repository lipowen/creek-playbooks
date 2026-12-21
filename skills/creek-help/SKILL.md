---
name: creek-help
description: >-
  Use when a Creek user asks how to use creek-playbooks, which playbook fits
  their task, what to say to get started, or why a Creek command asks for
  login. Provides concise guidance and copyable prompts without editing files
  or deploying.
---

# Creek Help

Answer questions about `creek-playbooks`, suggest the right phrasing, and point to the relevant reference file. Do **not** start coding, editing files, or deploying on a help question — let the user send the prompt first.

## Language rule

Always respond in the same language the user writes in. Keep CLI commands, flags, file paths, and JSON keys exact.

## How to help

1. **Identify what the user is stuck on:**
   - First time using Creek or unsure how to phrase a request → read [`references/how-to-ask.md`](references/how-to-ask.md).
   - Looking for a ready-to-paste prompt for a specific app or task → read [`references/recipes.md`](references/recipes.md).
   - Unsure which workflow handles their goal → summarize the matching playbook from [`../creek-mode/SKILL.md`](../creek-mode/SKILL.md).
   - Asking what a sandbox is, what happens after it expires, or whether to sign up → read [`references/sandbox-and-account.md`](references/sandbox-and-account.md) and answer in its plain wording.
   - Wondering whether something works without signing up → read [`../creek-mode/references/auth-matrix.md`](../creek-mode/references/auth-matrix.md) and [`../creek-mode/references/creek-facts.md`](../creek-mode/references/creek-facts.md).
2. **Keep it actionable and short:**
   - Give the direct answer first.
   - Provide at most **one** copyable prompt tailored to what they asked, adapted from [`references/recipes.md`](references/recipes.md).
   - Link the file where the details live.
3. **Remember:** If the user actually asks to do the work (for example, "build and deploy a sign-up form"), switch to [`../creek-mode/SKILL.md`](../creek-mode/SKILL.md) instead of treating it as a help question.
