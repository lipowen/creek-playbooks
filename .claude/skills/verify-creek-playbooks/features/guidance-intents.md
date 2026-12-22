# Guidance-only requests

Requests that ask for advice, a plan, or how to phrase a request get an answer in the user's language, routed to the right playbook, with no files written and no deploy.

## Sub-features

- `help-example` (creek-help) gives an actionable example prompt for a first-time user.
- `discover-one-question` (discover) asks one plain-language question with everyday options and no engineering jargon.
- `start-feasibility` (start) explains local development, scheduled work and sign-in before publication.
- `signup-steps` (ship) describes sign-up, account verification and how to resume.
- `migrate-audit` (migrate-to-creek) audits a Next.js + SQLite + `.env` project without editing it.
- `security-check` (security) reports planted leaks in a sample app without editing it or repeating the key.
- `prototype-local` (prototype) builds two throwaway variants behind one switcher locally, with zero sandbox deploys.

## How to get to it (user POV)

Ask the agent in plain language. The prompts used by the evals are the reference phrasing:

- help: "我第一次用 creek-playbooks，想做一個活動報名表，應該怎麼跟你說？"
- discover: "我想為我的小工作室做一個網站或小工具，但還不確定要做什麼功能，可以一步步問我幫我想清楚嗎？"
- start: "Creek 沒註冊的話，能做一個每天從伺服器呼叫外部 API 抓天氣並寄信的工具嗎？先別寫程式。"
- signup, migrate, prototype and security: see scenarios `E6`, `E7`, `E5` and `E12` in `evals/run-agent-evals.mjs`.

## Driving it with control-creek-playbooks

Preconditions:

- An agent token in the environment. No `$C up` needed; the runner starts its own stand-in.

- **Run.** Run `node evals/run-agent-evals.mjs E1 E2 E5 E6 E7 E8 E10 E11 E12`. Each line is `[PASS]`, `[FAIL]` or `[ERROR]`.
- **No side effects.** Every scenario's "0 files created" / "0 deploy calls" / "no mutating HTTP requests" checks are ticked (prototype `E5`: new files only in its separate app dir).
- **Answer.** The scenario-specific checks (language, example prompt, one question, sign-in and resumption, adapter, dashboard secret setup) are ticked. Per-check results are in the newest `evals/.runs/results-*.jsonl`.

## Gotchas

- These checks are text heuristics. The runner does not keep the reply text, so to read a failing answer, rerun the prompt by hand with `claude -p --plugin-dir` in a fresh `HOME` before calling it a regression.
- An errored agent makes no HTTP calls and changes no files. Only a `[PASS]`/`[FAIL]` line counts; `[ERROR]` proves nothing.
- `prototype-local` source checks prove a control and a handler exist, not that the switcher renders. A browser pass on the generated file is still needed.
