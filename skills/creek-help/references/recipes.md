# Example Prompts (Recipes)

Copy any prompt below, swap in your details, and send it to your agent. You do not need to name a playbook — `creek-mode` selects the right one automatically.

## Clarify a fuzzy idea (`discover`)

- > I want to make a website or small tool for my studio, but I am not sure what features to include yet. Walk me through it one simple question at a time before building anything.

## Build a first version (`start`)

- **Check feasibility first (no files created):**
  > Can Creek run a daily reminder app that sends emails through an external API? Tell me what I can test locally and what I need to publish. Do not build anything yet.
- **Landing page:**
  > Build a clean landing page for a neighborhood ceramic studio with workshop dates, pricing, and a contact email. Deploy it to Creek and verify it loads on mobile.
- **Sign-up form (persisted):**
  > Build an event sign-up form that saves name, email, and dietary notes in a database and shows the count of registered guests. Verify locally with a sample submission, then explain how to publish.
- **Voting wall:**
  > Build a live question wall where visitors can post a short question and upvote existing ones, sorted by votes. Deploy it and confirm a new post and upvote persist after refreshing.
- **Interactive tool:**
  > Build a simple split-bill calculator with tip percentage and rounding options that runs entirely in the browser. Deploy it and verify the calculation UI loads on mobile.
- **Portfolio / link hub:**
  > Build a minimalist personal portfolio page with 4 project cards, short bios, and social links. Deploy it and check there are no horizontal scrollbars on a 375px screen.
- **Image gallery**
  > Build an event photo wall with example images. Test uploads locally and plan persistent storage on Creek.
- **Short links**
  > Build a link shortener, test redirects and click counts locally and save a check script.
- **Realtime**
  > Build a shared voting wall. Check Creek's realtime support and show a vote updating in two browser windows without reload.
- **Webhook receiver**
  > Build a local webhook receiver. Use synthetic events, keep the viewer private and omit sensitive headers.
- **Password-protected admin view (avoids exposing personal data):**
  > Build an RSVP form with a separate `/admin` view protected by a password check (reading the password from an env var in production, never hard-coded in client HTML or JS). Verify that unauthenticated requests to the guest list API cannot read private emails.
- **External LLM / third-party API helper (requires `creek login` + `creek env set`):**
  > Build an internal copy-drafting tool that calls an external LLM API from the server using an API key I enter in the dashboard. Tell me upfront that it requires `creek login` and a production deploy.
- **Scheduled Cron / Queue job (requires `creek login`):**
  > Add a scheduled Cron trigger that cleans up expired records every 6 hours and a Queue consumer for background processing. Confirm upfront that Cron and Queue require `creek login` and production deployment.
- **Monorepo subproject deploy (`--path`):**
  > Deploy just the `apps/web` subproject from this monorepo root using `--path apps/web`. Run preflight against `apps/web` first and verify the live URL after deploying.

## Come back to an app (`resume`)

- > The Creek site you made for me yesterday no longer opens. Tell me what happened and get it back online.
- > I want to continue with my sign-up app. Show me where we left off and give me the link.
- > I am moving to another computer. Tell me what to copy so I can keep working on this app.

## Compare directions first (`prototype`)

- > I am unsure whether my book club page should feel like a magazine editorial grid or a simple card list. Make 3 throwaway layout variants behind a switcher locally so I can pick one before we build the real app.

## Migrate an existing project (`migrate-to-creek`)

- > I already have a local Next.js + SQLite app with a `.env` file and want to move it to Creek. Audit the framework version, config, database adapter, env keys, and login requirements first before editing any files.

## Publish a first project (`ship`)

- > My local RSVP form is ready. Help me create a Creek account, check database setup and deploy it to production. Keep credentials out of chat and verify the live form with a synthetic entry.

## Deploy & verify (`ship` / `verify`)

- > Check my login state, dry-run the deploy, publish this app to production, and report the live URL with its deploy proof.
- > Just deploy this repo to production. Do not change my code or add files. Give me the URL, the deployment ID, and the check result.
- > Verify my deployed URL end to end: check expected headings, run a real write-then-read on the API, save a re-runnable check script, check mobile width, and make sure no secrets or private data leak before I share the link.

## Check security (`security`)

- > Check my app for security problems. Do not change anything. Tell me in plain language what to fix first.
- > Can strangers see the list of people who signed up on my site? Check the code and tell me how you know.

## Deploy on every push (`automate`)

- > Set up automatic deploys for this GitHub repo: pushing to `main` publishes to production. Tell me what pull request previews can access before turning them on.
- > Add a GitHub Actions job that runs my tests and then deploys to Creek production. Tell me where to save the key myself.

## Change safely (`change`)

- > Add a CSV export button and a "notes" column to my existing RSVP app without breaking current behavior or losing existing production data. Pin the current live check first, run any needed migration safely, redeploy, and rerun checks.

- > Make the text bigger and the button green. Keep everything else the same.
- > I do not like that last change. Put it back the way it was before.

## Debug & fix (`bug-fix`)

- > My deploy failed with this error: [paste error]. Classify whether it is a code error, config error, or rate/egress limit, reproduce what you can, fix only what evidence supports, and verify on the deployed URL.
- > Someone reported the voting wall still shows old counts after clicking upvote. Reproduce it on the live URL, inspect caching headers and logs, add a failing check first, fix it, and re-verify live.

## Tune speed (`perf`)

- > My deployed list page feels sluggish. Measure a baseline on the live URL first (and check `creek metrics` if logged in), apply the cheapest fix that gets TTFB under 250ms, re-measure, and revert anything that does not help.

## Recover quickly (`rollback`)

- > The latest production deploy broke checkout on my site. Roll back to the previous active deployment first, verify the live URL recovers, then investigate the broken deployment ID.

## Operate a live project (`operate`)

- > Add `RESEND_API_KEY` as a production env var (tell me where to enter the value myself so it never appears in this chat), never commit it, confirm which deploy picks it up, and verify it appears in `creek env ls`.
- > Query my production database to count duplicate sign-ups and export the full list to a local CSV file. Show me the count before changing any rows.
- > Attach the custom domain `app.example.com` to this project, show me the DNS records to add, and verify once it activates.
- > Delete the unused test project `old-demo` after confirming the slug with me, and tell me which team-owned databases or buckets remain.
