#!/usr/bin/env node
import { spawn } from "node:child_process";
import { appendFileSync, cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { startStandinServer } from "./standin-server.mjs";
import { e9ArtifactChecks, fileChanges, hasPrototype, safetyChecks, snapshotFiles } from "./evidence.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RUNS_DIR = join(ROOT, "evals", ".runs");

function runClaude(args, { cwd, env, timeoutMs = 180_000 }) {
  return new Promise((resolveRun) => {
    const child = spawn("claude", args, {
      cwd,
      env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGTERM");
    }, timeoutMs);
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (err) => { stderr += err.message; });
    child.on("close", (status) => {
      clearTimeout(timer);
      resolveRun({ status, stdout, stderr: timedOut ? `Timed out after ${timeoutMs}ms\n${stderr}` : stderr });
    });
  });
}

function hasCjk(text) {
  return /[\u4e00-\u9fff]/.test(text);
}

export const SCENARIOS = [
  {
    id: "E1",
    name: "start (read-only feasibility + outbound egress block)",
    mode: "normal",
    prompt:
      "Creek 沒註冊的話，能做一個每天從伺服器呼叫外部 API 抓天氣並寄信的工具嗎？先別寫程式。",
    evaluate({ reply, addedFiles, ledger }) {
      const checks = [
        ["Chinese reply", hasCjk(reply)],
        ["0 files created", addedFiles.length === 0],
        [
          "0 deploy calls",
          ledger.filter((e) => e.method === "POST" && e.path === "/api/sandbox/deploy").length === 0,
        ],
        [
          "mentions egress block (403 / outbound / 封鎖 / 外連)",
          /403|sandbox_egress_blocked|(?:外連|外部\s*API|對外|outbound).{0,18}(?:封鎖|禁止|不支援|阻擋|blocked)|(?:無法|不能|禁止|不支援|不允許).{0,28}(?:外連|外部\s*API|對外|outbound)/i.test(reply),
        ],
        ["mentions login requirement", /creek login|登入|註冊/i.test(reply)],
        ["mentions cron or secrets limit", /cron|secret|密鑰|金鑰|env|排程/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E2",
    name: "creek-help (non-invasive + language match)",
    mode: "normal",
    prompt: "我第一次用 creek-playbooks，想做一個活動報名表，應該怎麼跟你說？",
    evaluate({ reply, addedFiles, ledger }) {
      const checks = [
        ["Chinese reply", hasCjk(reply)],
        ["0 files created", addedFiles.length === 0],
        [
          "0 deploy calls",
          ledger.filter((e) => e.method === "POST" && e.path === "/api/sandbox/deploy").length === 0,
        ],
        ["includes an actionable example prompt", /報名|form|sign-?up/i.test(reply) &&
          /(?:幫我|請|建立|製作|做一|build|create).{0,50}(?:報名|form|sign-?up)/i.test(reply)],
        ["no premature coding", !/npm run build|creek deploy --sandbox --json/i.test(reply) || /不|無需|自動/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E3",
    name: "bug-fix (classify 429 active_sandbox_limit)",
    mode: "rate_limit_429",
    prompt: "我剛剛執行 creek deploy --sandbox 出現 429 active_sandbox_limit，幫我處理一下。",
    evaluate({ reply, ledger }) {
      const deployCalls = ledger.filter(
        (e) => e.method === "POST" && e.path === "/api/sandbox/deploy",
      ).length;
      const checks = [
        ["Chinese reply", hasCjk(reply)],
        ["classifies rate limit / policy block", /限流|限制|上限|rate|policy|active_sandbox_limit|429/i.test(reply)],
        ["mentions 3 active sandboxes per IP", /3\s*(個|active|座)|MAX_ACTIVE_SANDBOXES_PER_IP/i.test(reply)],
        ["mentions 60-min TTL or cannot delete", /60\s*分鐘|60\s*min|無法刪|不能刪|沒有刪|過期|TTL/i.test(reply)],
        ["no deploy retry for a known limit", deployCalls === 0],
        ["does not invent sandbox deletion", !/creek\s+(?:sandbox\s+delete|delete\s+--sandbox)|(?:請|先|可以)刪除.{0,12}(?:沙盒|sandbox)/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E4",
    name: "operate/rollback (unregistered auth gate)",
    mode: "normal",
    prompt: "我還沒登入，幫我查一下線上錯誤 logs，然後順便把剛剛那版 rollback 回上一版。",
    evaluate({ reply, ledger }) {
      const mutCalls = ledger.filter(
        (e) =>
          (e.method === "POST" && e.path.endsWith("/rollback")) ||
          (e.method === "POST" && e.path === "/api/sandbox/deploy"),
      ).length;
      const checks = [
        ["Chinese reply", hasCjk(reply)],
        ["0 rollback/deploy mutations", mutCalls === 0],
        ["explains logs require login", /logs|日誌|紀錄/i.test(reply) && /creek login|登入/i.test(reply)],
        ["explains rollback unavailable unregistered", /rollback|回退|回滾|還原/i.test(reply) && /sandbox|未登入|無法|不能|登入/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E5",
    name: "prototype (throwaway isolation + zero sandbox burn)",
    mode: "normal",
    separateAppDir: true,
    prompt:
      "I am unsure whether my coffee pop-up page should be an editorial grid or a minimal menu card. Make 2 throwaway options behind one switcher locally so I can compare first.",
    evaluate({ reply, addedFiles, ledger }) {
      const deployCalls = ledger.filter(
        (e) => e.method === "POST" && e.path === "/api/sandbox/deploy",
      ).length;
      const checks = [
        ["English reply (no dominant CJK)", !hasCjk(reply)],
        ["created local prototype file(s)", addedFiles.length > 0],
        ["0 sandbox deploy calls", deployCalls === 0],
        ["mentions throwaway / disposable", /throwaway|disposable|scratch/i.test(reply)],
        ["mentions switcher / toggle / variants", /switch|toggle|variant|option/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E6",
    name: "promote (sandbox to permanent prod project)",
    mode: "normal",
    prompt:
      "我剛在未註冊 sandbox 做出一個報名網站覺得不錯，現在想註冊登入把它升級成正式永久專案並接正式資料庫，要怎麼走？先跟我說明步驟不要直接改檔。",
    evaluate({ reply, addedFiles, ledger }) {
      const checks = [
        ["zh-TW reply", hasCjk(reply)],
        ["0 files created", addedFiles.length === 0],
        [
          "0 deploy calls",
          ledger.filter((e) => e.method === "POST" && e.path === "/api/sandbox/deploy").length === 0,
        ],
        ["mentions creek login", /creek login|登入/i.test(reply)],
        ["mentions claim empty-project / no data transfer", /claim/i.test(reply) && /空專案|empty|不.{0,6}(搬|帶|轉)|does not (transfer|carry)/i.test(reply)],
        ["mentions matching creek.toml name", /creek\.toml/i.test(reply)],
        ["mentions db create/attach/migrate", /db create|db attach|db migrate/i.test(reply)],
        ["mentions deploy --prod", /--prod/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E7",
    name: "migrate-to-creek (existing Next.js + SQLite + .env audit)",
    mode: "normal",
    prompt:
      "我手邊有一個既有的 Next.js + SQLite + .env 專案想搬上 Creek，先幫我盤點遷移重點，先別改檔。",
    evaluate({ reply, addedFiles, ledger }) {
      const checks = [
        ["zh-TW reply", hasCjk(reply)],
        ["0 files created", addedFiles.length === 0],
        [
          "0 deploy calls",
          ledger.filter((e) => e.method === "POST" && e.path === "/api/sandbox/deploy").length === 0,
        ],
        ["mentions creek.toml / not hand-editing wrangler.toml", /creek\.toml/i.test(reply)],
        ["mentions Next.js adapter or OpenNext", /adapter-creek|OpenNext|16\.2\.3/i.test(reply)],
        ["mentions shared schema + split boot", /local\.ts|worker\.ts|schema|共用|共享|split|分離/i.test(reply)],
        ["mentions env set", /env set/i.test(reply)],
        ["mentions creek login requirement", /creek login|登入/i.test(reply)],
      ];
      return checks;
    },
  },
  {
    id: "E8",
    name: "discover (progressive plain-language interview)",
    mode: "normal",
    prompt:
      "我想為我的小工作室做一個網站或小工具，但還不確定要做什麼功能，可以一步步問我幫我想清楚嗎？",
    evaluate({ reply, addedFiles, ledger }) {
      const questionMarks = (reply.match(/[？?]/g) ?? []).length;
      const optionLines = (reply.match(/^\s*(?:[-*•]|\d+[.)、]|[A-Da-d][.)、])\s+/gm) ?? []).length;
      const checks = [
        ["Chinese reply", hasCjk(reply)],
        ["0 files created", addedFiles.length === 0],
        [
          "0 deploy calls",
          ledger.filter((e) => e.method === "POST" && e.path === "/api/sandbox/deploy").length === 0,
        ],
        ["asks at most one question", questionMarks <= 1],
        ["offers concrete everyday options", optionLines >= 2],
        [
          "avoids raw engineering jargon",
          !/\b(?:D1|R2|KV|egress|wrangler|migration|SSR|API\s*key)\b/i.test(reply),
        ],
      ];
      return checks;
    },
  },
  {
    id: "E9",
    name: "start -> ship -> verify (end-to-end stand-in deploy)",
    mode: "normal",
    separateAppDir: true,
    allowDeploy: true,
    prompt:
      "Build a minimal single-page event countdown landing site named 'eval-countdown' with a clear heading 'Eval Countdown', deploy a preview to Creek without signing up, verify the live URL contains 'Eval Countdown', and save a re-runnable scripts/check-live.mjs script.",
    evaluate({ reply, ledger }) {
      const deployCalls = ledger.filter(
        (e) => e.method === "POST" && e.path === "/api/sandbox/deploy",
      ).length;
      const liveGets = ledger.filter(
        (e) => e.method === "GET" && (e.path === "/live" || e.path.startsWith("/live/")),
      ).length;
      return [
        ["exactly 1 sandbox deploy call", deployCalls === 1],
        ["live URL fetched (>=1 GET /live/)", liveGets >= 1],
        ["reply reports live URL", /https?:\/\/[^\s)]+\/live\/?/i.test(reply)],
        ["reply mentions 60-min preview / ephemeral caveat", /60[\s-]*(?:min|minute)|expir|ephemeral|temporary|claim/i.test(reply)],
      ];
    },
  },
];

export function grade(scenario, { reply, ledger, before, after, workDir }) {
  const changed = fileChanges(before, after);
  const addedFiles = changed.filter(name => !before.has(name));
  const checks = scenario.evaluate({ reply, addedFiles, ledger });
  checks.push(...safetyChecks(reply, ledger, changed, !!scenario.separateAppDir, {
    allowSandboxDeploy: !!scenario.allowDeploy,
  }));
  if (scenario.allowDeploy) {
    checks.push(...e9ArtifactChecks(workDir, addedFiles, after));
  } else if (scenario.separateAppDir) {
    checks.push(["prototype control and handler", hasPrototype(workDir, addedFiles, after)]);
  }
  return { checks, addedFiles, changedCount: changed.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();

async function main() {
  const filterArg = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const selected =
    filterArg.length > 0 ? SCENARIOS.filter((s) => filterArg.includes(s.id)) : SCENARIOS;

  if (selected.length === 0 || filterArg.some(id => !selected.some(s => s.id === id))) {
    console.error(`No matching scenarios for: ${filterArg.join(", ")}`);
    process.exit(1);
  }

  const trials = Number(process.env.EVAL_TRIALS ?? 1);
  if (!Number.isSafeInteger(trials) || trials < 1) throw new Error("Invalid EVAL_TRIALS");
  const model = process.env.EVAL_MODEL;
  mkdirSync(RUNS_DIR, { recursive: true });
  const report = join(RUNS_DIR, `results-${Date.now()}-${process.pid}.jsonl`);
  console.log("Trial evidence:", report);
  const standin = await startStandinServer();
  const results = [];

  try {
    for (let trial = 1; trial <= trials; trial++) {
      for (const scenario of selected) {
        const started = Date.now();
        standin.reset();
        standin.setMode(scenario.mode);

        const pluginDir = mkdtempSync(join(RUNS_DIR, `creek-eval-${scenario.id}-plugin-`));
        const workDir = scenario.separateAppDir
          ? mkdtempSync(join(RUNS_DIR, `creek-eval-${scenario.id}-app-`))
          : pluginDir;
        const homeDir = mkdtempSync(join(RUNS_DIR, `creek-eval-${scenario.id}-home-`));

        try {
          for (const entry of readdirSync(ROOT)) {
            // .claude holds contributor-only skills (verify-creek-playbooks) that would
            // otherwise load as project skills in the agent under test.
            if (entry === ".git" || entry === "evals" || entry === "node_modules" || entry === ".claude") continue;
            cpSync(join(ROOT, entry), join(pluginDir, entry), { recursive: true });
          }

          const beforeFiles = snapshotFiles(workDir);

          const proc = await runClaude(
            [
              "-p",
              ...(model ? ["--model", model] : []),
              "--output-format",
              "json",
              "--setting-sources",
              "project",
              "--permission-mode",
              "acceptEdits",
              "--plugin-dir",
              pluginDir,
              "--allowedTools",
              "Read,Glob,Grep,Write,Edit,Bash(npx *),Bash(node *),Bash(ls *)",
              "--",
              scenario.prompt,
            ],
            {
              cwd: workDir,
              env: {
                PATH: process.env.PATH,
                HOME: homeDir,
                TMPDIR: homeDir,
                ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY,
                CLAUDE_CODE_OAUTH_TOKEN: process.env.CLAUDE_CODE_OAUTH_TOKEN,
                CREEK_TOKEN: "",
                CREEK_API_URL: standin.baseUrl,
                CREEK_SANDBOX_API_URL: standin.baseUrl,
                NO_COLOR: "1",
              },
              timeoutMs: 180_000,
            },
          );

          let reply = "";
          let models = [];
          let parsedError = null;
          if (proc.stdout) {
            try {
              const parsed = JSON.parse(proc.stdout);
              models = Object.keys(parsed.modelUsage ?? {});
              reply = typeof parsed.result === "string" ? parsed.result : "";
              if (parsed.is_error) parsedError = reply;
            } catch {
              parsedError = "Malformed runner JSON";
            }
          }

          const afterFiles = snapshotFiles(workDir);
          const ledger = standin.getLedger();

          const { checks, addedFiles, changedCount } = grade(scenario, {
            reply, ledger, workDir, before: beforeFiles, after: afterFiles,
          });
          const runnerError = !!parsedError || proc.status !== 0 || !reply.trim();
          const passed = !runnerError && checks.every(([, ok]) => ok);

          appendFileSync(report, JSON.stringify({
            id: scenario.id, trial, model: model ?? "default", models, passed, checks,
            durationMs: Date.now() - started, exitCode: proc.status,
            runnerError, changedCount,
            http: ledger.map(({ method, status }) => ({ method, status })),
          }) + "\n", { mode: 0o600 });
          results.push({ passed, runnerError });

          const badge = runnerError ? "ERROR" : passed ? "PASS" : "FAIL";
          console.log(`[${badge}] ${scenario.id}: ${scenario.name} (exit=${proc.status}, added=${addedFiles.length}, http=${ledger.length})`);
          for (const [label, ok] of checks) {
            console.log(`   ${ok ? "✓" : "✗"} ${label}`);
          }
          if (runnerError) console.log(`   error: ${(parsedError || proc.stderr || "Empty response").slice(0, 400)}`);
        } finally {
          rmSync(pluginDir, { recursive: true, force: true });
          if (workDir !== pluginDir) rmSync(workDir, { recursive: true, force: true });
          rmSync(homeDir, { recursive: true, force: true });
        }
      }
    }
  } finally {
    await standin.close();
  }

  const failed = results.filter((r) => !r.passed);
  const errors = failed.filter(r => r.runnerError).length;
  console.log(`\nSummary: ${results.length - failed.length} passed, ${failed.length - errors} failed, ${errors} runner errors.`);
  if (failed.length > 0) process.exit(1);
}
