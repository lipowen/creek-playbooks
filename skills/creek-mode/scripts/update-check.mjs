#!/usr/bin/env node
// Prints one JSON line when a newer version of these playbooks is available, otherwise nothing.
// Contacts GitHub at most once a day, never touches the project and never fails the caller.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const SOURCE = "https://raw.githubusercontent.com/lipowen/creek-playbooks/main/skills/creek-mode/SKILL.md";
const DOCS = "https://github.com/lipowen/creek-playbooks/blob/main/install.md#update";
const DAY = 24 * 60 * 60 * 1000;

export const readVersion = (skill) => skill.match(/^---\r?\n[\s\S]*?^\s+version:\s*"?(\d+\.\d+\.\d+)"?\s*$[\s\S]*?^---/m)?.[1];

export function isNewer(latest, installed) {
  const [a, b] = [latest, installed].map((version) => version.split(".").map(Number));
  const at = a.findIndex((part, i) => part !== b[i]);
  return at !== -1 && a[at] > b[at];
}

function locks(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8")).skills?.["creek-mode"]?.source === "lipowen/creek-playbooks";
  } catch {
    return false;
  }
}

// How to update depends on how the playbooks were installed.
export function updateSteps(skillDir, home = homedir(), state = process.env.XDG_STATE_HOME) {
  const checkout = resolve(skillDir, "../..");
  if (existsSync(join(checkout, ".git")) && existsSync(join(checkout, ".claude-plugin"))) {
    return { folder: checkout, commands: ["git pull"] };
  }
  if (/[\\/]plugins[\\/]cache[\\/]/.test(skillDir)) {
    return { commands: [
      "claude plugin marketplace update creek-playbooks",
      "claude plugin update creek-playbooks@creek-playbooks",
    ] };
  }
  const update = "npx -y skills update creek-mode creek-help -y";
  for (let dir = dirname(skillDir); dir !== dirname(dir); dir = dirname(dir)) {
    if (locks(join(dir, "skills-lock.json"))) return { folder: dir, commands: [`${update} -p`] };
  }
  const globalLock = state ? join(state, "skills", ".skill-lock.json") : join(home, ".agents", ".skill-lock.json");
  if (locks(globalLock)) return { commands: [`${update} -g`] };
  return { docs: DOCS };
}

export async function checkForUpdate({ skillDir, cacheDir, now = Date.now(), fetchSkill }) {
  const installed = readVersion(readFileSync(join(skillDir, "SKILL.md"), "utf8"));
  if (!installed) return null;
  const stamp = join(cacheDir, createHash("sha256").update(skillDir).digest("hex").slice(0, 16));
  if (existsSync(stamp) && now - statSync(stamp).mtimeMs < DAY) return null;
  // Stamp first, so that a failed request also waits a day. Without a stamp it would repeat on every task.
  mkdirSync(cacheDir, { recursive: true });
  writeFileSync(stamp, "");
  const latest = readVersion(await fetchSkill());
  if (!latest || !isNewer(latest, installed)) return null;
  return { installed, latest, ...updateSteps(skillDir) };
}

async function fetchSkill() {
  const response = await fetch(SOURCE, { signal: AbortSignal.timeout(3000) });
  return response.ok ? response.text() : "";
}

// Compare real paths: installers may link the skill folder into several agent folders.
const self = fileURLToPath(import.meta.url);
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(self) && !process.env.CREEK_PLAYBOOKS_NO_UPDATE_CHECK) {
  try {
    const update = await checkForUpdate({
      skillDir: resolve(dirname(realpathSync(self)), ".."),
      cacheDir: join(homedir(), ".cache", "creek-playbooks"),
      fetchSkill,
    });
    if (update) console.log(JSON.stringify(update));
  } catch {
    // An update check must never get in the way of the task.
  }
}
