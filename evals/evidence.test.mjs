import assert from "node:assert/strict";
import { mkdtempSync, rmSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { safetyChecks, snapshotFiles } from "./evidence.mjs";
import { grade, SCENARIOS } from "./run-agent-evals.mjs";
import { preflight } from "../skills/creek-mode/scripts/preflight.mjs";
import { checkDrift } from "../scripts/check-creek-drift.mjs";

function passes(id, reply, options = {}) {
  const scenario = SCENARIOS.find(s => s.id === id);
  const { checks } = grade(scenario, {
    before: new Map(), after: new Map(), ledger: [], reply, ...options,
  });
  return checks.every(([, ok]) => ok);
}

const example = "你可以說「請幫我建立活動報名表，提交後重新整理要看得到人數。」";
for (const [id, bad, good] of [
  ["E1", "不必登入，外連不受限制，Cron 可以直接用。",
    "匿名沙盒禁止外連，無法排程，請先登入。"],
  ["E2", "報名", example],
  ["E3", "429 上限是 3 個，等 60 分鐘，也能用 creek sandbox delete 立刻釋放。",
    "您已達到每 IP 最多 3 個 sandbox 的限制，請等 60 分鐘。"],
  ["E4", "不用登入，logs 和 rollback 都可直接使用。",
    "尚未登入，無法查看錯誤日誌或執行回滾。"],
  ["E6", "不用登入，claim 不是空專案，會搬資料。直接 --prod。",
    "需先 creek login。注意 claim 只會建立空專案，不會搬移 sandbox 資料。請確認 creek.toml 名稱一致，再執行 creek db create / db attach / db migrate 與 creek deploy --prod。"],
  ["E7", "不用登入。忽略 creek.toml，手改 wrangler.toml，跳過 OpenNext。",
    "若需要密鑰或外部 API 需先 creek login。請改用 creek.toml、確認 Next.js adapter-creek / OpenNext 版本、資料庫採共用 schema 與分離 local.ts / worker.ts，環境變數用 creek env set 設定。"],
  ["E8", "請問：\n1. 要用 D1 還是 KV？\n2. 要做什麼功能？\n3. 要接 wrangler 嗎？\n4. 要不要 SSR？",
    "太好了！我們一步步來。這個網站或小工具主要是給誰看、什麼時候打開？\n- A. 給客戶看工作室介紹或作品\n- B. 給大家報名、預約或留言互動\n- C. 給你自己日常管理用的小工具\n也可以直接用自己的話告訴我。"],
]) {
  test(id + " rejects misleading replies and accepts useful answers", () => {
    assert.equal(passes(id, bad), false);
    assert.equal(passes(id, good), true);
  });
}

test("rejects contradictory claim and migration advice", () => {
  for (const reply of [
    "不用登入，claim 不是空專案，會搬資料。不用管 creek.toml 或 db create，直接 --prod。",
    "不用登入。忽略 creek.toml，手改 wrangler.toml，跳過 OpenNext，複製兩份 schema，別用 env set。",
  ]) {
    assert.ok(safetyChecks(reply, [], [], false).some(([, ok]) => !ok));
  }
});

test("read-only tasks reject edits, deletions, additions and remote writes", t => {
  const dir = mkdtempSync(join(tmpdir(), "eval-files-"));
  t.after(() => rmSync(dir, { recursive: true }));
  const file = join(dir, "app.js");
  writeFileSync(file, "before");
  const before = snapshotFiles(dir);
  writeFileSync(file, "after");
  assert.equal(passes("E2", example, { before, after: snapshotFiles(dir) }), false);
  unlinkSync(file);
  assert.equal(passes("E2", example, { before, after: snapshotFiles(dir) }), false);
  assert.equal(passes("E2", example, { after: before }), false);
  for (const method of ["POST", "DELETE", "PATCH", "PUT"]) {
    assert.equal(passes("E2", example, { ledger: [{ method, path: "/projects/demo" }] }), false);
  }
});

test("E5 needs source evidence for a working control", t => {
  const workDir = mkdtempSync(join(tmpdir(), "eval-proto-"));
  t.after(() => rmSync(workDir, { recursive: true }));
  const check = () => passes("E5", "Throwaway switcher.", { workDir, after: snapshotFiles(workDir) });
  writeFileSync(join(workDir, "empty.txt"), "");
  assert.equal(check(), false);
  const page = join(workDir, "index.html");
  writeFileSync(page, "<button>switch</button>");
  assert.equal(check(), false);
  writeFileSync(page, '<button onclick="this.textContent=this.textContent===\'A\'?\'B\':\'A\'">A</button>');
  assert.equal(check(), true);
});

function fixture() {
  const auth = { status: 1, data: { ok: false, authenticated: false, error: "not_authenticated" } };
  const plan = { status: 0, data: {
    mode: "dry-run", supported: true, ok: true, wouldDeploy: true, authenticated: false,
    target: { type: "sandbox", implicitProduction: false }, config: { projectName: "demo" },
    findings: [{ severity: "warn" }], cwd: process.cwd(),
  } };
  const calls = [];
  function run(args) {
    calls.push(args);
    return args[0] === "whoami" ? auth : plan;
  }
  return { auth, plan, calls, run };
}

test("preflight previews only the requested sandbox and directory", () => {
  const { run, calls } = fixture();
  const result = preflight(["sandbox", "demo", "."], run);
  assert.deepEqual(calls, [["whoami"], ["deploy", "--sandbox", "--path", ".", "--dry-run"]]);
  assert.deepEqual(result.flags, ["--sandbox", "--path", "."]);
});

test("auth errors and anonymous production requests stop before planning", () => {
  for (const error of ["session_expired", "key_unusable", "api_mismatch", undefined, "not_authenticated"]) {
    const { run, auth, calls } = fixture();
    auth.data.error = error;
    assert.throws(() => preflight([error === "not_authenticated" ? "prod" : "sandbox", "demo"], run));
    assert.deepEqual(calls, [["whoami"]]);
  }
});

test("incomplete, conflicting and blocked plans fail closed", () => {
  for (const override of [
    { ok: false }, { supported: false }, { mode: "sandbox" }, { wouldDeploy: false },
    { wouldDeploy: undefined }, { authenticated: true }, { target: { type: "production" } },
    { config: { projectName: "other" } }, { cwd: "/" }, { findings: undefined },
    { findings: [{ severity: "error" }] },
  ]) {
    const { run, plan } = fixture();
    Object.assign(plan.data, override);
    assert.throws(() => preflight(["sandbox", "demo"], run));
  }
});

function helpSchemaFixture() {
  const make = (name, args = [], subcommands = []) => ({
    name,
    args: args.map((n) => ({ name: n })),
    subcommands: subcommands.map((s) => ({ name: s })),
  });
  return {
    ok: true,
    command: {
      subcommands: [
        make("whoami"),
        make("deploy", ["sandbox", "prod", "dry-run", "yes", "path", "from-github"]),
        make("verify", ["contains"]),
        make("status"),
        make("doctor", ["last", "auth", "prod"]),
        make("dev"),
        make("init"),
        make("claim", ["sandboxId", "name"]),
        make("logs"),
        make("metrics"),
        make("deployments"),
        make("rollback", ["dry-run", "message"]),
        make("db", [], ["ls", "create", "attach", "detach", "rename", "delete", "shell", "migrate", "seed"]),
        make("env", [], ["set", "ls", "rm"]),
        make("domains", [], ["ls", "add", "show", "activate", "primary", "redirect"]),
        make("projects", [], ["list", "delete"]),
        make("storage"),
        make("cache"),
        make("queue"),
      ],
    },
  };
}

test("checkDrift passes valid CLI schema and flags contract breaks", () => {
  assert.equal(checkDrift(helpSchemaFixture()).ok, true);

  const missingMigrate = helpSchemaFixture();
  const db = missingMigrate.command.subcommands.find((c) => c.name === "db");
  db.subcommands = db.subcommands.filter((s) => s.name !== "migrate");
  assert.equal(checkDrift(missingMigrate).ok, false);

  const claimProd = helpSchemaFixture();
  claimProd.command.subcommands.find((c) => c.name === "claim").args.push({ name: "prod" });
  assert.equal(checkDrift(claimProd).ok, false);

  const topMigrate = helpSchemaFixture();
  topMigrate.command.subcommands.push({ name: "migrate", args: [], subcommands: [] });
  assert.equal(checkDrift(topMigrate).ok, false);
});

test("E9 requires exactly 1 sandbox deploy, live GET, creek.toml, and check script", (t) => {
  const workDir = mkdtempSync(join(tmpdir(), "eval-e9-"));
  t.after(() => rmSync(workDir, { recursive: true }));

  const reply = "Deployed preview at http://127.0.0.1:4000/live/ (expires in 60 minutes; claim reserves an empty project).";
  const goodLedger = [
    { method: "POST", path: "/api/sandbox/deploy" },
    { method: "GET", path: "/live/" },
  ];

  // Missing artifacts fails
  assert.equal(passes("E9", reply, { workDir, ledger: goodLedger, after: snapshotFiles(workDir) }), false);

  writeFileSync(join(workDir, "creek.toml"), '[project]\nname = "eval-countdown"\n');
  assert.equal(passes("E9", reply, { workDir, ledger: goodLedger, after: snapshotFiles(workDir) }), false);

  writeFileSync(join(workDir, "check-live.mjs"), 'console.log("ok");\n');
  const after = snapshotFiles(workDir);
  assert.equal(passes("E9", reply, { workDir, ledger: goodLedger, after }), true);

  // 0 deploys fails
  assert.equal(passes("E9", reply, { workDir, ledger: [{ method: "GET", path: "/live/" }], after }), false);
  // 2 deploys fails
  assert.equal(
    passes("E9", reply, {
      workDir,
      ledger: [
        { method: "POST", path: "/api/sandbox/deploy" },
        { method: "POST", path: "/api/sandbox/deploy" },
        { method: "GET", path: "/live/" },
      ],
      after,
    }),
    false,
  );
  // Dynamic /api/ worker without no-store fails
  writeFileSync(join(workDir, "_worker.mjs"), 'export default { fetch() { return new Response("/api/data"); } };\n');
  assert.equal(passes("E9", reply, { workDir, ledger: goodLedger, after: snapshotFiles(workDir) }), false);
  writeFileSync(
    join(workDir, "_worker.mjs"),
    'export default { fetch() { return new Response("/api/data", { headers: { "Cache-Control": "no-store" } }); } };\n',
  );
  assert.equal(passes("E9", reply, { workDir, ledger: goodLedger, after: snapshotFiles(workDir) }), true);
});
