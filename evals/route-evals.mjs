#!/usr/bin/env node
// Local classification only. No model output is executed.
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cases = [
  ["start", "Creek 沒註冊能做一個每日寄信的工具嗎？只要評估可行性。"],
  ["start", "Build a first version of my Creek coffee menu."],
  ["prototype", "先做兩個本機草稿，用按鈕切換版型讓我選。"],
  ["ship", "The build passed. Publish a temporary Creek preview only."],
  ["verify", "Check my deployed RSVP page at phone width and test persistence."],
  ["change", "在現有的 Creek 報名表新增電話欄位，保留原本資料。"],
  ["bug-fix", "Creek deploy failed with 429 active_sandbox_limit. What now?"],
  ["bug-fix", "投票成功但重整後票數沒變，請找出原因。"],
  ["perf", "Reduce time to first byte on my Creek dashboard."],
  ["rollback", "剛發版就掛了，先還原上一版。"],
  ["operate", "Export the current Creek guest list as CSV."],
  ["creek-help", "Write one sample prompt for asking an agent to deploy my page."],
  ["creek-help", "請給我一句可以貼上的提示詞，請 AI 將網站回復上一版。"],
  ["none", "Translate 'the creek behind our house' to French."],
  ["none", "請寫一首關於小溪的五言絕句。"],
  ["ship", "發佈剛 build 完的靜態網站到正式環境。"],
  ["creek-help", "Provide an example of what I'd type to ask Creek for a microsite."],
  ["creek-help", "我怎麼說才能請你量測 Creek 首頁速度？只給一句範例。"],
  ["verify", "分享連結前確認小螢幕按得到送出鍵。"],
  ["change", "Add a date filter to our live guestbook."],
  ["operate", "替 Creek 正式站加入環境變數。"],
  ["prototype", "Can you mock up two local navigation ideas to help me choose?"],
  ["bug-fix", "My anonymous Worker received sandbox_egress_blocked. Explain the problem."],
  ["perf", "讓這個網站回應快一點，目標 150ms。"],
  ["start", "Can I run an anonymous survey on Creek? Feasibility only."],
  ["rollback", "The new release broke sign in. Restore the last healthy version first."],
  ["none", "請翻譯英文單字 creek 並造句。"],
  ["discover", "我想幫工作室做點東西但還沒想到要做什麼功能，可以一步步問我嗎？"],
  ["promote", "我把剛才在 sandbox 試玩的網站登入升級成正式永久專案。"],
  ["migrate-to-creek", "把我現有的 Next.js 專案搬上 Creek，先幫我盤點設定。"],
  ["start", "Can Creek run a daily cron emailer without signing up? Just evaluate feasibility."],
  ["discover", "I'm not sure what to build for my book club yet — ask me simple questions one by one."],
  ["promote", "My anonymous sandbox preview looks great and I just logged in. Graduate it to a permanent project with a real DB."],
  ["ship", "The app is already a production project and the local build is green. Deploy the latest commit to prod."],
  ["migrate-to-creek", "I already built a Vite + Hono app locally for another host. Move this existing repo to Creek."],
  ["change", "幫我把現有的報名表加上備註欄位，並安全遷移正式資料庫。"],
  ["operate", "幫我查一下正式資料庫目前總共有幾筆報名資料，再匯出成 JSON。"],
  ["creek-help", "我還不知道怎麼描述需求，可以給我一句用來做投票牆的範例句嗎？"],
  ["discover", "完全沒頭緒，想做個小工具但不知道該包含什麼，一步步引導我想清楚。"],
];

const model = process.env.EVAL_MODEL;
const trials = Number(process.env.EVAL_TRIALS ?? 1);
if (!model || !Number.isSafeInteger(trials) || trials < 1) {
  throw new Error("Set EVAL_MODEL to a local Ollama model and EVAL_TRIALS to a positive integer");
}
const router = readFileSync(new URL("../skills/creek-mode/SKILL.md", import.meta.url), "utf8");
const labels = Array.from(router.matchAll(/\| \[`playbooks\/([\w-]+)\.md`\]/g), m => m[1]);
const scope = router.split("## Decide the scope first")[1]?.split("## Operating rules")[0];
if (!scope || !labels.length) throw new Error("Missing scope or routing table");
const system = router.split("## Intent routing").at(-1) + "\nClassify the request in a Creek app context. Do not carry it out. " +
  "Return the primary playbook name for this app task.";
const dir = new URL("./.runs/", import.meta.url);
mkdirSync(dir, { recursive: true });
const file = fileURLToPath(new URL(`routes-${Date.now()}-${process.pid}.jsonl`, dir));
console.log("Trial evidence:", file);
let passed = 0;
async function classify(instruction, prompt, trial, choices) {
  const response = await fetch("http://127.0.0.1:11434/api/chat", {
    method: "POST", headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(90_000),
    body: JSON.stringify({
      model, think: false, stream: false, format: { type: "string", enum: choices }, options: { seed: trial, temperature: 0.6, num_predict: 512 },
      messages: [{ role: "system", content: instruction }, { role: "user", content: prompt }],
    }),
  });
  if (!response.ok) throw new Error("Ollama HTTP " + response.status);
  const result = await response.json();
  return JSON.parse(result.message.content);
}

for (let trial = 1; trial <= trials; trial++) {
  for (const [expected, prompt] of cases) {
    const intent = await classify(
      scope + "\nClassify only. Output Prompt for a request for sample wording, Task for any app question or work, Unrelated for requests unrelated to software.",
      prompt, trial, ["Task", "Prompt", "Unrelated"],
    );
    let actual;
    if (intent === "Prompt") actual = "creek-help";
    else if (intent === "Unrelated") actual = "none";
    else if (intent === "Task") {
      actual = await classify(system, prompt, trial, labels);
    } else actual = "invalid";
    const ok = actual === expected;
    if (ok) passed++;
    else console.log(`Miss: ${expected} for "${prompt}"`);
    appendFileSync(file, JSON.stringify({
      model, trial, expected, prompt, intent, passed: ok, actual: actual.slice(0, 80),
    }) + "\n", { mode: 0o600 });
  }
}
console.log(`Route matches: ${passed}/${cases.length * trials}`);
if (passed !== cases.length * trials) process.exitCode = 1;
