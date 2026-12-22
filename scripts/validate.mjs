#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const EXPECTED_PLAYBOOKS = [
  "discover",
  "start",
  "migrate-to-creek",
  "resume",
  "prototype",
  "ship",
  "automate",
  "verify",
  "security",
  "change",
  "bug-fix",
  "perf",
  "rollback",
  "operate",
];

const JSON_FILES = [
  "plugin.json",
  ".agents/skills.json",
  ".cursor-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  ".claude-plugin/marketplace.json",
];

const BANNED_TERMS = [
  { label: "pstack", regex: /\bpstack\b/i },
  { label: "poteto", regex: /\bpoteto\b/i },
  { label: "You own", regex: /\bYou own\b/i },
  { label: "Non-negotiables", regex: /\bNon-negotiables\b/i },
  { label: "Laziness Protocol", regex: /\bLaziness Protocol\b/i },
  { label: "Foundational Thinking", regex: /\bFoundational Thinking\b/i },
  { label: "Prove It Works", regex: /\bProve It Works\b/i },
  { label: "Subtract Before You Add", regex: /\bSubtract Before You Add\b/i },
  { label: "Minimize Reader Load", regex: /\bMinimize Reader Load\b/i },
  { label: "Model the Domain", regex: /\bModel the Domain\b/i },
  { label: "Boundary Discipline", regex: /\bBoundary Discipline\b/i },
  { label: "Sequence Verifiable Units", regex: /\bSequence Verifiable Units\b/i },
  { label: "Encode Lessons in Structure", regex: /\bEncode Lessons in Structure\b/i },
  { label: "**Reply:**", regex: /^\s*\*\*Reply:\*\*/m },
];

const AUDIENCE_BANNED = [
  { label: "student/students", regex: /\bstudents?\b/i },
  { label: "學員", regex: /學員/ },
];

const errors = [];

function fail(file, message) {
  errors.push(`${file}: ${message}`);
}

function walkFiles(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules" || entry === ".runs") continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walkFiles(full, out);
    else out.push(full);
  }
  return out;
}

function parseFrontmatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) return null;
  const fields = {};
  const lines = match[1].split(/\r?\n/);
  let currentKey = null;
  for (const line of lines) {
    const kv = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (kv) {
      currentKey = kv[1];
      fields[currentKey] = kv[2].trim();
    } else if (currentKey && /^\s+/.test(line)) {
      fields[currentKey] = `${fields[currentKey]} ${line.trim()}`.trim();
    }
  }
  return fields;
}

// 1. Validate JSON manifests
for (const rel of JSON_FILES) {
  const full = join(ROOT, rel);
  if (!existsSync(full)) {
    fail(rel, "missing required JSON file");
    continue;
  }
  try {
    JSON.parse(readFileSync(full, "utf-8"));
  } catch (err) {
    fail(rel, `invalid JSON (${err.message})`);
  }
}

// 2. Validate SKILL.md frontmatter
const skillsDir = join(ROOT, "skills");
if (!existsSync(skillsDir)) {
  fail("skills", "missing skills/ directory");
} else {
  for (const name of readdirSync(skillsDir)) {
    const dir = join(skillsDir, name);
    if (!statSync(dir).isDirectory()) continue;
    const skillFile = join(dir, "SKILL.md");
    const rel = relative(ROOT, skillFile);
    if (!existsSync(skillFile)) {
      fail(rel, "missing SKILL.md");
      continue;
    }
    const fm = parseFrontmatter(readFileSync(skillFile, "utf-8"));
    if (!fm) {
      fail(rel, "missing YAML frontmatter");
      continue;
    }
    if (fm.name !== name) {
      fail(rel, `frontmatter name "${fm.name ?? ""}" does not match folder "${name}"`);
    }
    if (!fm.description || fm.description === ">-" || fm.description === "|") {
      fail(rel, "frontmatter description is empty");
    }
  }
}

// 3. Validate playbooks
const routerPath = join(ROOT, "skills/creek-mode/SKILL.md");
const routerText = existsSync(routerPath) ? readFileSync(routerPath, "utf-8") : "";
const playbooksDir = join(ROOT, "skills/creek-mode/playbooks");

for (const pb of EXPECTED_PLAYBOOKS) {
  const rel = `skills/creek-mode/playbooks/${pb}.md`;
  const full = join(playbooksDir, `${pb}.md`);
  if (!existsSync(full)) {
    fail(rel, "missing expected playbook");
    continue;
  }
  const content = readFileSync(full, "utf-8");
  const firstFive = content.split(/\r?\n/).slice(0, 5).join("\n");
  if (!/^\*\*Scope:\*\*\s+.+/m.test(firstFive)) {
    fail(rel, "must open with a **Scope:** line within the first 5 lines");
  }
  const trimmedLines = content.trimEnd().split(/\r?\n/);
  const tail = trimmedLines.slice(-4).join("\n");
  if (!/^\*\*Evidence delivered:\*\*\s+.+/m.test(tail)) {
    fail(rel, "must end with an **Evidence delivered:** line");
  }
  if (!routerText.includes(`playbooks/${pb}.md`)) {
    fail("skills/creek-mode/SKILL.md", `does not reference playbooks/${pb}.md`);
  }
}

// Users only learn about a change when the version moves: the update check and plugin managers compare it.
const version = routerText.match(/^\s+version:\s*"(\d+\.\d+\.\d+)"$/m)?.[1];
if (!version) fail("skills/creek-mode/SKILL.md", 'frontmatter needs metadata.version, such as "1.2.3"');
for (const rel of ["plugin.json", ".cursor-plugin/plugin.json", ".claude-plugin/plugin.json"]) {
  if (!readFileSync(join(ROOT, rel), "utf-8").includes(`"version": "${version}"`)) {
    fail(rel, `version must match skills/creek-mode/SKILL.md (${version})`);
  }
}
const git = (...args) => spawnSync("git", ["-C", ROOT, ...args], { encoding: "utf-8" });
const base = git("merge-base", "HEAD", "origin/main").stdout?.trim();
if (base) {
  const changed = git("diff", "--name-only", base, "--", "skills").stdout +
    git("ls-files", "--others", "--exclude-standard", "--", "skills").stdout;
  const released = git("show", `${base}:.claude-plugin/plugin.json`).stdout;
  if (changed.trim() && released.includes(`"version": "${version}"`)) {
    fail("skills", `changed since origin/main but the version is still ${version}. Raise it in SKILL.md and the three plugin.json files`);
  }
} else if (existsSync(join(ROOT, ".git"))) {
  console.warn("Skipped the version bump check: origin/main is not available. Run git fetch origin main.");
}

// 4. Validate relative markdown links + 5. Originality & audience lint
const allFiles = walkFiles(ROOT);
const linkRegex = /\[[^\]]*\]\(([^)]+)\)/g;

for (const full of allFiles) {
  const rel = relative(ROOT, full);
  if (rel === "scripts/validate.mjs") continue;
  if (!/\.(md|json)$/i.test(rel)) continue;

  const text = readFileSync(full, "utf-8");
  const lines = text.split(/\r?\n/);

  // Relative markdown link checks
  if (rel.endsWith(".md")) {
    let inFence = false;
    lines.forEach((line, idx) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence;
        return;
      }
      if (inFence) return;
      linkRegex.lastIndex = 0;
      let match;
      while ((match = linkRegex.exec(line)) !== null) {
        const rawTarget = match[1].trim().split(/\s+/)[0];
        if (
          !rawTarget ||
          rawTarget.startsWith("#") ||
          /^(https?:|mailto:)/i.test(rawTarget)
        ) {
          continue;
        }
        const pathOnly = rawTarget.split("#")[0];
        if (!pathOnly) continue;
        const resolved = resolve(dirname(full), pathOnly);
        if (!existsSync(resolved)) {
          fail(`${rel}:${idx + 1}`, `broken relative link "${rawTarget}"`);
        }
      }
    });
  }

  // Banned lifted terms across all md/json files
  for (const rule of BANNED_TERMS) {
    lines.forEach((line, idx) => {
      if (rule.regex.test(line)) {
        fail(`${rel}:${idx + 1}`, `contains disallowed term "${rule.label}"`);
      }
    });
  }

  // Audience lint in user-facing files (exclude docs/instructor-notes.md)
  if (rel !== "docs/instructor-notes.md") {
    for (const rule of AUDIENCE_BANNED) {
      lines.forEach((line, idx) => {
        if (rule.regex.test(line)) {
          fail(`${rel}:${idx + 1}`, `user-facing file contains "${rule.label}"`);
        }
      });
    }
  }
}

if (errors.length > 0) {
  console.error(`Validation failed with ${errors.length} issue(s):`);
  for (const err of errors) console.error(`  - ${err}`);
  process.exit(1);
}

console.log(
  `OK — validated ${JSON_FILES.length} manifests, ${EXPECTED_PLAYBOOKS.length} playbooks, skills frontmatter, links, audience wording, and originality checks.`,
);
