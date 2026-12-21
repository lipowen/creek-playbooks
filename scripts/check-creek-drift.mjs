#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { closeSync, existsSync, mkdtempSync, openSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const LOCAL_CLI = "/Users/vincent/projects/solcreek/creek/packages/cli/dist/index.js";

const REQUIRED_TOP_LEVEL = [
  "whoami",
  "deploy",
  "verify",
  "status",
  "doctor",
  "dev",
  "init",
  "claim",
  "logs",
  "metrics",
  "deployments",
  "rollback",
  "db",
  "env",
  "domains",
  "projects",
  "storage",
  "cache",
  "queue",
];

const KNOWN_EXTRA_TOP_LEVEL = new Set([
  "login",
  "logout",
  "keys",
  "top",
  "dashboard",
  "restart",
  "stop",
  "ops",
]);

const FORBIDDEN_TOP_LEVEL = ["migrate", "billing", "usage"];

const REQUIRED_ARGS = {
  deploy: ["sandbox", "prod", "dry-run", "yes", "path", "from-github"],
  verify: ["contains"],
  doctor: ["last", "auth", "prod"],
  rollback: ["dry-run", "message"],
  claim: ["sandboxId", "name"],
};

const FORBIDDEN_ARGS = {
  claim: ["prod"],
};

const REQUIRED_SUBCOMMANDS = {
  db: ["ls", "create", "attach", "detach", "rename", "delete", "shell", "migrate", "seed"],
  env: ["set", "ls", "rm"],
  domains: ["ls", "add", "show", "activate", "primary", "redirect"],
  projects: ["list", "delete"],
};

export function checkDrift(schema) {
  const errors = [];
  const notes = [];
  const topList = schema?.command?.subcommands;
  if (!Array.isArray(topList)) {
    return {
      ok: false,
      errors: ["Malformed creek --help schema: missing command.subcommands array"],
      notes,
    };
  }

  const byName = new Map(topList.map((cmd) => [cmd.name, cmd]));

  for (const name of REQUIRED_TOP_LEVEL) {
    if (!byName.has(name)) errors.push(`Missing expected top-level command: ${name}`);
  }

  for (const name of FORBIDDEN_TOP_LEVEL) {
    if (byName.has(name)) {
      errors.push(`Unexpected top-level command "${name}" appeared — update creek-facts.md / auth-matrix.md`);
    }
  }

  for (const [cmdName, expectedArgs] of Object.entries(REQUIRED_ARGS)) {
    const cmd = byName.get(cmdName);
    if (!cmd) continue;
    const args = new Set((cmd.args ?? []).map((a) => a.name));
    for (const arg of expectedArgs) {
      if (!args.has(arg)) errors.push(`Missing expected flag/arg "${cmdName} --${arg}"`);
    }
  }

  for (const [cmdName, forbiddenArgs] of Object.entries(FORBIDDEN_ARGS)) {
    const cmd = byName.get(cmdName);
    if (!cmd) continue;
    const args = new Set((cmd.args ?? []).map((a) => a.name));
    for (const arg of forbiddenArgs) {
      if (args.has(arg)) {
        errors.push(`Unexpected flag "${cmdName} --${arg}" appeared — update playbooks and creek-facts.md`);
      }
    }
  }

  for (const [cmdName, expectedSubs] of Object.entries(REQUIRED_SUBCOMMANDS)) {
    const cmd = byName.get(cmdName);
    if (!cmd) continue;
    const subs = new Set((cmd.subcommands ?? []).map((s) => s.name));
    for (const sub of expectedSubs) {
      if (!subs.has(sub)) errors.push(`Missing expected subcommand "${cmdName} ${sub}"`);
    }
  }

  const known = new Set([...REQUIRED_TOP_LEVEL, ...KNOWN_EXTRA_TOP_LEVEL, ...FORBIDDEN_TOP_LEVEL]);
  for (const name of byName.keys()) {
    if (!known.has(name)) {
      notes.push(`New top-level command detected (informational): ${name}`);
    }
  }

  return { ok: errors.length === 0, errors, notes, commandCount: topList.length };
}

function loadHelpSchema() {
  const override = process.env.CREEK_CLI_JS;
  const localPath = override || (existsSync(LOCAL_CLI) ? LOCAL_CLI : null);
  const cmd = localPath ? process.execPath : "npx";
  const args = localPath ? [localPath, "--help"] : ["-y", "creek@latest", "--help"];

  // Write stdout to a regular file because `creek --help` exceeds the 64KB
  // pipe buffer (~85KB) and can truncate when exiting through a pipe.
  const dir = mkdtempSync(join(tmpdir(), "creek-drift-"));
  const outFile = join(dir, "help.json");
  const fd = openSync(outFile, "w");
  try {
    const res = spawnSync(cmd, args, {
      stdio: ["ignore", fd, "pipe"],
      timeout: 30_000,
    });
    closeSync(fd);
    if (res.error) throw res.error;
    if (res.status !== 0) {
      throw new Error(`creek --help exited ${res.status}: ${res.stderr?.toString("utf8") ?? ""}`);
    }
    const raw = readFileSync(outFile, "utf8");
    return { source: localPath ?? "npx -y creek@latest", schema: JSON.parse(raw) };
  } finally {
    try {
      closeSync(fd);
    } catch {
      // already closed
    }
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { source, schema } = loadHelpSchema();
  const result = checkDrift(schema);
  for (const note of result.notes) console.log(`NOTE: ${note}`);
  if (!result.ok) {
    console.error(`Drift check FAILED against ${source}:`);
    for (const err of result.errors) console.error(`  - ${err}`);
    process.exit(1);
  }
  console.log(
    `OK — verified ${result.commandCount} top-level commands and all documented CLI contracts (${source}).`,
  );
}
