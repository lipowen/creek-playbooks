#!/usr/bin/env node
// Read-only Creek Cloud preflight. Never execute a breadcrumb or a deploy.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, posix, resolve } from "node:path";
import { pathToFileURL } from "node:url";

function query(args) {
  const result = spawnSync("npx", ["-y", "creek@latest", ...args, "--json"], {
    encoding: "utf8", timeout: 60_000, stdio: ["ignore", "pipe", "inherit"],
  });
  if (result.error) throw result.error;
  try {
    return { status: result.status, data: JSON.parse(result.stdout) };
  } catch {
    throw new Error("Missing or malformed Creek JSON");
  }
}

// Agent files, notes and env variants that creek uploads when the output is the project folder.
const PRIVATE = /^(\.agents|\.claude|\.creek|\.cursor|\.env.*|AGENTS\.md|CLAUDE\.md|CREEK-NOTES\.md|skills-lock\.json)$/;
const TOOL = /^(?:check-live|verify|deploy|build|test)\.[cm]?[jt]s$|\.(?:sh|ps1|py)$/i;
// Creek's own skip list, whatever .assetsignore says.
const SKIPPED_DIRS = new Set(["node_modules", ".git", ".svn", ".hg", ".next", ".nuxt", ".output"]);
const SKIPPED_FILES = new Set([
  ".assetsignore", ".DS_Store", "Thumbs.db", ".env", ".env.local", ".env.production", ".gitignore", ".npmrc",
  ".eslintcache", "creek.toml", "wrangler.toml", "wrangler.json", "wrangler.jsonc",
]);

function uploadable(dir, prefix = "") {
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap(entry => {
    const path = prefix + entry.name;
    if (entry.isDirectory()) return SKIPPED_DIRS.has(entry.name) ? [] : uploadable(dir, path + "/");
    return entry.isFile() && !SKIPPED_FILES.has(entry.name) && !/(?:~|\.swp)$/.test(entry.name) ? [path] : [];
  });
}

// Creek reads .assetsignore with case-insensitive gitignore rules. Let git
// match them in an empty repository, so no other ignore file has a say.
// Returns the last matching rule for each path that has one.
function matchingRules(dir, paths) {
  const matched = new Map();
  const ignoreFile = join(dir, ".assetsignore");
  if (!paths.length || !existsSync(ignoreFile)) return matched;
  const repo = mkdtempSync(join(tmpdir(), "creek-ignore-"));
  try {
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith("GIT_")));
    const git = (args, input) => spawnSync("git", args, {
      cwd: repo, env, input, encoding: "utf8", maxBuffer: 256 * 1024 * 1024,
    });
    const init = git(["init", "-q", "--template="]);
    writeFileSync(join(repo, ".gitignore"), readFileSync(ignoreFile));
    const check = git(["-c", "core.ignoreCase=true", "-c", "core.excludesFile=",
      "check-ignore", "--no-index", "-v", "-z", "--stdin"], paths.join("\0") + "\0");
    // Exit 1 means that no path matched.
    if (init.status !== 0 || ![0, 1].includes(check.status)) {
      throw new Error("Cannot check .assetsignore. Install git, then rerun");
    }
    const fields = check.stdout.split("\0");
    for (let i = 0; i + 3 < fields.length; i += 4) matched.set(fields[i + 3], fields[i + 2]);
    return matched;
  } finally {
    rmSync(repo, { recursive: true, force: true });
  }
}

// Files that the HTML pages load, directly or through other scripts and styles.
function loadedByPages(dir, files) {
  const loaded = new Set(files.filter(path => /\.html?$/i.test(path)));
  for (const from of loaded) {
    if (!/\.(?:html?|[cm]?js|css|webmanifest)$/i.test(from)) continue;
    const text = readFileSync(join(dir, from), "utf8");
    const mentions = name => [name, encodeURI(name)].some(form => {
      for (let i = text.indexOf(form); i >= 0; i = text.indexOf(form, i + 1)) {
        // The name must be a whole URL: "til.js" is not a mention of "util.js",
        // and "scripts/a.js" is not a mention of "a.js".
        if (/(?:^|["'`(=\s,])(?:\.\/)?$/.test(text.slice(Math.max(0, i - 3), i)) &&
            !/^[\w.\/-]/.test(text.slice(i + form.length))) return true;
      }
      return false;
    });
    for (const path of files) {
      if (!loaded.has(path) && (mentions(posix.relative(posix.dirname(from), path)) || mentions("/" + path))) {
        loaded.add(path);
      }
    }
  }
  return loaded;
}

// Private files in `dir`, the folder creek uploads. `appDir` is the project folder.
export function exposedFiles(dir, appDir = dir) {
  if (!existsSync(dir)) return [];
  const files = uploadable(dir);
  const rules = matchingRules(dir, files);
  const confirmed = path => rules.get(path)?.startsWith("!") === true;
  const published = files.filter(path => !rules.has(path) || confirmed(path));
  const exposed = new Set(published.map(path => path.split("/")[0]).filter(name => PRIVATE.test(name)));

  // scripts/ can hold private tooling next to browser code. When the project
  // folder itself is uploaded, a script needs a page that loads it, an
  // exclusion, or a "!" rule that confirms it as public. A separate build
  // output holds generated files, so only known tooling names count there.
  const scripts = published.filter(path => path.startsWith("scripts/"));
  if (scripts.length) {
    const loaded = resolve(dir) === resolve(appDir) ? loadedByPages(dir, published) : null;
    for (const path of scripts) {
      const name = posix.basename(path);
      if (PRIVATE.test(name) || (!confirmed(path) && (TOOL.test(name) || (loaded && !loaded.has(path))))) {
        exposed.add(path);
      }
    }
  }
  return [...exposed];
}

export function preflight([target, project, subdir, ...extra], run = query) {
  if (target !== "prod" || !project || extra.length || subdir?.startsWith("-")) {
    throw new Error("Usage: preflight.mjs prod <expected-project> [subdir]");
  }
  // The dry run accepts names that the server rejects when it creates the project.
  if (!/^[a-z0-9][a-z0-9-]*[a-z0-9]$/.test(project) || project.includes("-git-")) {
    throw new Error("Invalid project name: use lowercase letters, digits and hyphens, start and end with a letter or digit, and avoid -git-");
  }
  const { status, data: auth } = run(["whoami"]);
  const signedIn = status === 0 && auth?.ok === true && auth.authenticated === true && !auth.error;
  if (!signedIn) {
    if (status === 1 && auth?.ok === false && auth.authenticated === false &&
        auth.error === "not_authenticated" && auth.tokenSource == null) {
      throw new Error("Publishing requires creek login. Follow user-steps.md and recheck whoami.");
    }
    throw new Error("Check credentials, CREEK_TOKEN and the API, then rerun whoami");
  }

  const flags = ["--prod", ...(subdir ? ["--path", subdir] : [])];
  const { status: exit, data: plan } = run(["deploy", ...flags, "--dry-run"]);
  if (exit !== 0 || plan?.ok !== true || plan.error || plan.mode !== "dry-run" || plan.supported !== true ||
      plan.wouldDeploy !== true || !Array.isArray(plan.findings) ||
      plan.findings.some(f => !["info", "warn"].includes(f?.severity))) {
    throw new Error("Blocked deploy plan. Inspect dry-run findings before proceeding");
  }
  if (plan.authenticated !== signedIn || plan.target?.type !== "production" ||
      plan.target.implicitProduction !== false || plan.config?.projectName !== project ||
      !plan.cwd || realpathSync(plan.cwd) !== realpathSync(resolve(subdir ?? "."))) {
    throw new Error("Unexpected account state, target, project or directory");
  }
  const output = plan.config.buildOutput;
  if (typeof output !== "string" || !output) throw new Error("Missing build output in deploy plan");
  const exposed = exposedFiles(resolve(plan.cwd, output), plan.cwd);
  if (exposed.length) {
    throw new Error("Private files would be published: " + exposed.join(", ") + ". List them in .assetsignore. " +
      "If the site needs a listed script, confirm it as public with a rule such as !scripts/<file>");
  }
  return { ok: true, flags, config: plan.config, bindings: plan.bindings, findings: plan.findings };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    console.log(JSON.stringify(preflight(process.argv.slice(2))));
  } catch (error) {
    console.error(JSON.stringify({ ok: false, message: error.message }));
    process.exitCode = 1;
  }
}
