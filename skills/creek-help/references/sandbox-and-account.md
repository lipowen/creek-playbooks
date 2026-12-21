# Sandbox or Account? A Plain-Language Guide

Use this page to explain to someone who does not write code what happens when they try Creek without signing up, and when signing up is worth it. Technical details and source references live in [`creek-facts.md`](../../creek-mode/references/creek-facts.md).

## What a sandbox is

A sandbox is a free, temporary copy of your app on the internet. You get a link that opens on any phone or computer, so you can try the app yourself or send it to a friend. No account is needed. The first time you deploy, Creek asks you to accept its Terms of Service.

## What to expect

- **The link lasts 60 minutes.** After that, the app and its link disappear.
- **Anything typed into the app disappears too.** Form entries, sign-ups, and uploaded pictures are deleted with the sandbox. Signing up later does not bring them back.
- **Every deploy makes a new link.** Each change you put online gets a fresh address. A link you shared earlier keeps showing the older version until it expires, so share the newest link.
- **Old sandboxes cannot be deleted early.** They simply expire.
- **One internet connection can keep 3 sandboxes running at once** and deploy at most 5 times an hour. Everyone on the same Wi-Fi shares this limit. If you hit it, wait for older sandboxes to expire (at most an hour), or sign up.
- **Each sandbox accepts 1,000 requests in total and 50 different visitors.** Opening one page usually makes several requests (the page, its styles, scripts, and data), so expect a few hundred page views at most. Enough to show a few people, not to run an event.
- **A sandbox app cannot contact other online services from its server.** Examples: sending email through a mail service, asking an AI service, or fetching weather data. After 5 such attempts, your internet connection is blocked from sandboxes for 24 hours. Your agent checks for this before deploying.
- **No secret keys, scheduled jobs, or background tasks.** Things like "store my API password" or "run every morning at 8" need an account.

## Your app lives in a folder on your computer

The sandbox only runs a copy. The real app is the project folder on your computer. Keep that folder safe: copy it somewhere, or ask your agent to "save a version with git" after each change that works. If the folder is lost, an expired sandbox cannot give the app back.

## When to stay in the sandbox and when to sign up

Stay in the sandbox when you are:

- trying out an idea,
- showing the app to someone today,
- typing only test data you do not mind losing.

Sign up (`creek login`) when:

- the link has to keep working after an hour,
- real people will enter information you need to keep,
- the app has to send email, use an AI service, or talk to any other online service,
- you need secret keys, scheduled jobs, or your own domain name,
- you want to see error logs or undo a bad release.

## Moving from a sandbox to an account

After signing up, your agent deploys the same code from your folder to a permanent address (see the `promote` playbook). Data typed into the sandbox does not move over: enter it again, or keep a copy before the sandbox expires.
