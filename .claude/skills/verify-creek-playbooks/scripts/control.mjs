#!/usr/bin/env node
// Verification harness for creek-playbooks: runs the real `creek` CLI the
// playbooks direct against the repo's local stand-in server
// (evals/standin-server.mjs). The agent path is evals/run-agent-evals.mjs.
// Zero dependencies. Run through ./control-creek-playbooks or ./doctor.
import { spawn, spawnSync } from "node:child_process";
import {
  existsSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "../../../..");
const STANDIN = join(ROOT, "evals/standin-server.mjs");
const STATE_ROOT = join(tmpdir(), "verify-creek-playbooks");
const EVIDENCE_ROOT = join(ROOT, "evals/.runs/verify");
const CREEK_PIN = process.env.VERIFY_CREEK_VERSION ?? "0.4.59";
const VALID_TOKEN = "crk_sk_test_standin";
const MODES = ["normal", "rate_limit_429", "egress_403", "broken_500"];

const die = (msg, code = 1) => { console.error(`control: ${msg}`); process.exit(code); };

// ---------- run state ----------
function runId() {
  if (process.env.VERIFY_RUN) return process.env.VERIFY_RUN;
  const cur = join(STATE_ROOT, "current");
  return existsSync(cur) ? readFileSync(cur, "utf8").trim() : null;
}
function loadState({ required = true } = {}) {
  const id = runId();
  const file = id && join(STATE_ROOT, id, "state.json");
  if (!file || !existsSync(file)) {
    if (required) die("no active run. Start one with: control-creek-playbooks up");
    return null;
  }
  return JSON.parse(readFileSync(file, "utf8"));
}
function saveState(state) {
  writeFileSync(join(state.scratch, "state.json"), JSON.stringify(state, null, 2));
}
function nextEvidence(state, label) {
  state.seq = (state.seq ?? 0) + 1;
  saveState(state);
  const slug = label.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").slice(0, 40).toLowerCase();
  return join(state.evidence, `${String(state.seq).padStart(2, "0")}-${slug}`);
}
function pidAlive(pid) {
  try { process.kill(pid, 0); return true; } catch { return false; }
}
function pidCommand(pid) {
  const r = spawnSync("ps", ["-o", "command=", "-p", String(pid)], { encoding: "utf8" });
  return r.stdout.trim();
}
function listenerPids(port) {
  const r = spawnSync("lsof", ["-nP", `-iTCP:${port}`, "-sTCP:LISTEN", "-t"], { encoding: "utf8" });
  return r.stdout.split("\n").filter(Boolean).map(Number);
}
async function http(state, path, init = {}) {
  const res = await fetch(state.baseUrl + path, init);
  const text = await res.text();
  return { status: res.status, headers: Object.fromEntries(res.headers), text };
}
function args(argv) {
  const flags = {}; const rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--") { rest.push(...argv.slice(i + 1)); break; }
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=", 2);
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] !== undefined && !argv[i + 1].startsWith("--")) flags[k] = argv[++i];
      else flags[k] = true;
    } else rest.push(a);
  }
  return { flags, rest };
}
function gitRev() {
  const r = spawnSync("git", ["-C", ROOT, "rev-parse", "--short", "HEAD"], { encoding: "utf8" });
  const dirty = spawnSync("git", ["-C", ROOT, "status", "--porcelain"], { encoding: "utf8" }).stdout.trim();
  return r.stdout.trim() + (dirty ? "+dirty" : "");
}
// ---------- commands ----------
async function up(flags) {
  const mode = flags.mode ?? "normal";
  if (!MODES.includes(mode)) die(`unknown mode ${mode}; valid: ${MODES.join(", ")}`);
  mkdirSync(STATE_ROOT, { recursive: true });
  const id = `${new Date().toISOString().replace(/[-:]/g, "").replace(/\..+/, "")}-${process.pid}`;
  const scratch = join(STATE_ROOT, id);
  mkdirSync(scratch, { recursive: true });
  const evidence = join(EVIDENCE_ROOT, id);
  mkdirSync(evidence, { recursive: true });
  const log = join(scratch, "standin.log");
  const out = openSync(log, "a");
  const child = spawn(process.execPath, [STANDIN, "--mode", mode, "--port", String(flags.port ?? 0)], {
    detached: true, stdio: ["ignore", out, out],
  });
  child.unref();
  let baseUrl = null;
  for (let i = 0; i < 100 && !baseUrl; i++) {
    await new Promise(r => setTimeout(r, 100));
    const line = readFileSync(log, "utf8").split("\n").find(l => l.startsWith("{"));
    if (line) baseUrl = JSON.parse(line).baseUrl;
    if (!pidAlive(child.pid)) break;
  }
  if (!baseUrl) {
    try { process.kill(child.pid); } catch {}
    die(`stand-in did not start; see ${log}`);
  }
  const state = {
    runId: id, pid: child.pid, baseUrl, port: Number(new URL(baseUrl).port), mode,
    scratch, evidence, creekHome: join(scratch, "creek-home"), gitRev: gitRev(),
    creekPin: process.env.CREEK_CLI_JS ? `local:${process.env.CREEK_CLI_JS}` : `creek@${CREEK_PIN}`,
    startedAt: new Date().toISOString(), seq: 0,
  };
  mkdirSync(state.creekHome, { recursive: true });
  // Ready means usable: the control endpoint answers and the ledger is empty.
  const ready = await http(state, "/_eval/ledger");
  if (ready.status !== 200) die(`stand-in not ready: /_eval/ledger -> ${ready.status}`);
  saveState(state);
  writeFileSync(join(STATE_ROOT, "current"), id);
  writeFileSync(join(evidence, "run.json"), JSON.stringify({ ...state, scratch: undefined }, null, 2));
  console.log(JSON.stringify({ ok: true, runId: id, baseUrl, mode, pid: child.pid, evidence }));
  console.error(`READY. For parallel runs pin this one with: export VERIFY_RUN=${id}`);
}

async function setMode([mode]) {
  const state = loadState();
  const r = await http(state, "/_eval/mode", { method: "POST", body: JSON.stringify({ mode }) });
  if (r.status !== 200) die(r.text);
  state.mode = mode; saveState(state);
  console.log(r.text);
}

async function reset() {
  const state = loadState();
  const r = await http(state, "/_eval/reset", { method: "POST" });
  state.mode = "normal"; saveState(state);
  console.log(r.text);
}

async function ledger(flags) {
  const state = loadState();
  const r = await http(state, "/_eval/ledger");
  const data = JSON.parse(r.text);
  if (flags.save) {
    const file = nextEvidence(state, `ledger-${flags.save}`) + ".json";
    writeFileSync(file, JSON.stringify(data, null, 2));
    console.error(`saved ${file}`);
  }
  if (flags.summary) {
    console.log(`mode=${data.mode} count=${data.count}`);
    for (const e of data.entries) console.log(`${e.method} ${e.path} -> ${e.status}${e.headers["x-api-key"] ? " [api-key]" : ""}`);
  } else console.log(JSON.stringify(data, null, 2));
}

function creekEnv(state, signedIn) {
  return {
    ...process.env,
    HOME: state.creekHome,
    CREEK_TOKEN: signedIn ? VALID_TOKEN : "",
    CREEK_API_URL: state.baseUrl,
    CREEK_SANDBOX_API_URL: state.baseUrl,
    NO_COLOR: "1",
  };
}

function creek(flags, rest) {
  const state = loadState();
  if (rest.length === 0) die("usage: control-creek-playbooks creek [--signed-in] [--cwd DIR] -- <creek args>");
  const cwd = resolve(flags.cwd ?? process.cwd());
  const local = process.env.CREEK_CLI_JS;
  const cmd = local ? process.execPath : "npx";
  const cmdArgs = local ? [local, ...rest] : ["-y", `creek@${CREEK_PIN}`, ...rest];
  const r = spawnSync(cmd, cmdArgs, {
    cwd, env: creekEnv(state, !!flags["signed-in"]), encoding: "utf8", timeout: 120_000,
  });
  const file = nextEvidence(state, `creek-${rest.filter(a => !a.startsWith("-")).slice(0, 2).join("-")}`) + ".json";
  let json = null;
  try { json = JSON.parse(r.stdout.trim()); } catch {}
  writeFileSync(file, JSON.stringify({
    command: `creek ${rest.join(" ")}`, cwd, signedIn: !!flags["signed-in"], cli: state.creekPin,
    exitCode: r.status, stdout: r.stdout, stderr: r.stderr, json,
  }, null, 2));
  process.stdout.write(r.stdout);
  process.stderr.write(r.stderr);
  console.error(`[exit ${r.status}] evidence: ${file}`);
  process.exit(r.status ?? 1);
}

function fixture(flags) {
  const state = loadState();
  const name = flags.name ?? "verify-app";
  const marker = flags.marker ?? "VERIFY-OK-MARKER";
  const dir = mkdtempSync(join(state.scratch, `fixture-${name}-`));
  mkdirSync(join(dir, "dist"), { recursive: true });
  writeFileSync(join(dir, "dist/index.html"),
    `<!doctype html><html><head><title>${name}</title></head><body><h1>${marker}</h1></body></html>`);
  writeFileSync(join(dir, "package.json"),
    JSON.stringify({ name, private: true, scripts: { build: "echo built" } }, null, 2));
  writeFileSync(join(dir, "creek.toml"),
    `[project]\nname = "${name}"\n\n[build]\ncommand = "npm run build"\noutput = "dist"\n`);
  console.log(dir);
}

async function fetchPath(flags, [path]) {
  const state = loadState();
  if (!path) die("usage: control-creek-playbooks fetch <path, e.g. /live/>");
  const r = await http(state, path);
  const file = nextEvidence(state, `fetch-${path}`) + ".json";
  writeFileSync(file, JSON.stringify({ url: state.baseUrl + path, ...r }, null, 2));
  console.log(`HTTP ${r.status}\ncache-control: ${r.headers["cache-control"] ?? ""}\n\n${r.text}`);
  console.error(`evidence: ${file}`);
}

function status() {
  const state = loadState({ required: false });
  if (!state) { console.log("no active run"); return; }
  console.log(JSON.stringify({ ...state, alive: pidAlive(state.pid) }, null, 2));
}

function down(flags) {
  const state = loadState();
  const cmd = pidAlive(state.pid) ? pidCommand(state.pid) : "";
  if (cmd && cmd.includes("standin-server.mjs") && cmd.includes(String(process.execPath).split("/").pop())) {
    process.kill(state.pid, "SIGTERM");
    console.error(`stopped stand-in pid ${state.pid}`);
  } else if (cmd) {
    console.error(`pid ${state.pid} is not our stand-in (${cmd}); left running`);
  }
  if (!flags["keep-scratch"]) rmSync(state.scratch, { recursive: true, force: true });
  const cur = join(STATE_ROOT, "current");
  if (existsSync(cur) && readFileSync(cur, "utf8").trim() === state.runId) rmSync(cur);
  console.log(JSON.stringify({ ok: true, runId: state.runId, evidenceKept: state.evidence, evidenceExists: existsSync(state.evidence) }));
}

async function doctor(flags) {
  const results = [];
  const check = (name, ok, detail, level = "FAIL") => results.push({ name, ok, level: ok ? "OK" : level, detail });
  const nodeMajor = Number(process.versions.node.split(".")[0]);
  check("node >= 20", nodeMajor >= 20, process.version);
  check("repo stand-in present", existsSync(STANDIN), STANDIN);
  const state = loadState({ required: false });
  if (!state) {
    check("active run", false, "none: run `control-creek-playbooks up`");
  } else {
    const alive = pidAlive(state.pid);
    check("stand-in process alive", alive, `pid ${state.pid}`);
    check("stand-in is ours", alive && pidCommand(state.pid).includes("standin-server.mjs"), pidCommand(state.pid));
    const listeners = listenerPids(state.port);
    check("port owned by our pid", listeners.includes(state.pid), `port ${state.port} listeners: ${listeners.join(",") || "none"}`);
    try {
      const r = await http(state, "/_eval/ledger");
      check("control endpoint answers", r.status === 200, `${state.baseUrl} mode=${JSON.parse(r.text).mode}`);
    } catch (e) { check("control endpoint answers", false, e.message); }
    const creekCfg = join(state.creekHome, ".creek/config.json");
    const stored = existsSync(creekCfg) && JSON.parse(readFileSync(creekCfg, "utf8")).token;
    check("creek HOME isolated (no stored key)", !stored, state.creekHome);
    check("same checkout as run", gitRev().split("+")[0] === state.gitRev.split("+")[0], `run ${state.gitRev}, now ${gitRev()}`, "WARN");
  }
  for (const r of results) console.log(`${r.level.padEnd(4)} ${r.name}${r.detail ? ` — ${r.detail}` : ""}`);
  const failed = results.filter(r => r.level === "FAIL");
  console.log(failed.length ? `\nNOT READY (${failed.length} failing)` : "\nREADY");
  process.exit(failed.length ? 1 : 0);
}

const HELP = `control-creek-playbooks <command>

  up [--mode M] [--port P]        start a stand-in run (modes: ${MODES.join(", ")})
  status                          show the active run
  mode <M>                        switch stand-in failure mode
  reset                           clear ledger, sandboxes, projects; mode -> normal
  ledger [--summary] [--save NAME] HTTP requests the stand-in received
  fixture [--name N] [--marker T] create a static app dir (creek.toml + dist/) in scratch; prints path
  creek [--signed-in] [--cwd DIR] -- <args>   run pinned creek CLI against the stand-in
  fetch <path>                    GET a stand-in path (e.g. /live/) like a browser would
  down [--keep-scratch]           stop our stand-in, remove scratch, keep evidence
  doctor                          read-only health check of the active run

Evidence: ${EVIDENCE_ROOT}/<run-id>/`;

const [command, ...argv] = process.argv.slice(2);
const { flags, rest } = args(argv);
switch (command) {
  case "up": await up(flags); break;
  case "status": status(); break;
  case "mode": await setMode(rest); break;
  case "reset": await reset(); break;
  case "ledger": await ledger(flags); break;
  case "fixture": fixture(flags); break;
  case "creek": creek(flags, rest); break;
  case "fetch": await fetchPath(flags, rest); break;
  case "down": down(flags); break;
  case "doctor": await doctor(flags); break;
  default: console.log(HELP); process.exit(command && command !== "help" ? 1 : 0);
}
