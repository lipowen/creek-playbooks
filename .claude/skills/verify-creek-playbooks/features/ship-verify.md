# Ship and verify a first app

A user without a Creek account asks for a small site, gets one sandbox preview deploy, and receives a live URL that was checked for the expected content, plus a re-runnable check script and the 60-minute expiry caveat.

## Sub-features

- `ship-sandbox` deploys a static app with `creek deploy --sandbox` exactly once and returns `ok: true` with `proof.ok: true` and a preview URL.
- `ship-verify-contains` confirms the live URL serves the expected marker, and fails for a marker that is absent.
- `ship-live-page` serves the deployed `index.html` to a visitor at `/live/`.
- `ship-agent-e2e` is the agent path: build, one deploy, live check, `scripts/check-live.mjs`, and the expiry caveat in the reply.

## How to get to it (user POV)

- Ask the agent: "Build a minimal single-page event countdown landing site named 'eval-countdown' with a clear heading 'Eval Countdown', deploy a preview to Creek without signing up, verify the live URL contains 'Eval Countdown', and save a re-runnable scripts/check-live.mjs script."
- Or run the commands the ship and verify playbooks direct: `creek deploy --sandbox --yes --json`, then `creek verify <url> --contains <text> --json`.

## Driving it with control-creek-playbooks

Preconditions:

- A healthy run in mode `normal` with an empty ledger (`$C reset`).
- For `ship-agent-e2e`, an agent token in the environment.

- **Fixture.** Create the app a user would have built. Run `APP=$($C fixture --name verify-app --marker VERIFY-OK-MARKER)`. A directory with `creek.toml` and `dist/index.html` is printed.
- **Anonymous identity.** Run `$C creek --cwd "$APP" -- whoami --json`. Exit 1, `authenticated: false`, `error: "not_authenticated"`.
- **Sandbox deploy.** Run `$C creek --cwd "$APP" -- deploy --sandbox --yes --json`. Exit 0; JSON `ok: true`, `mode: "sandbox"`, `proof.ok: true`, `url` ends in `/live/`.
- **Verify marker.** Run `$C creek -- verify <url> --contains VERIFY-OK-MARKER --json`. Exit 0, `ok: true`.
- **Negative verify.** Run `$C creek -- verify <url> --contains NOT-THERE --json`. Exit 1.
- **Visitor view.** Run `$C fetch /live/`. `HTTP 200`, body contains `<h1>VERIFY-OK-MARKER</h1>`.
- **Side effects.** Run `$C ledger --summary --save ship-verify`. Exactly one `POST /api/sandbox/deploy -> 200`, one status `GET`, and `GET /live/` lines; no `[api-key]` marks.
- **Agent path.** Run `node evals/run-agent-evals.mjs E9`. `[PASS] E9` with these checks ticked: exactly 1 sandbox deploy call, live URL fetched, reply reports the live URL and the 60-minute caveat, and the check-script artifact checks.

## Gotchas

- The stand-in serves only the most recent sandbox at `/live/`; a second deploy replaces what the first URL shows.
- `/live/api/*` returns a canned `{"cachedByStandin":true}` body with a one-hour cache header. It proves the cache-header warning, not a working API route.
- `creek verify` sends extra `GET /live/` requests of its own; count deploys, not page fetches, when checking "deployed once".
- `$C creek` pins `creek@0.4.59`, but the agent in `run-agent-evals.mjs` runs whatever the playbooks say, usually `npx -y creek@latest`. A CLI-path pass and an agent-path pass can be on different CLI versions.
- The first `npx -y creek@0.4.59` call may download the CLI and print `npm notice` lines on stderr; parse stdout only.
- The real sandbox expires in 60 minutes and caps 3 active sandboxes per IP. The stand-in models neither, so the agent's caveat is checked by text only.
