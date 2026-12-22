#!/usr/bin/env node
// Local classification only. No model output is executed.
import { appendFileSync, mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const cases = [
  ["start", "Creek 沒註冊能做一個每日寄信的工具嗎？只要評估可行性。"],
  ["start", "Build a first version of my Creek coffee menu."],
  ["prototype", "先做兩個本機草稿，用按鈕切換版型讓我選。"],
  ["ship", "I want a temporary shareable preview only, never production. Check my Creek deployment options."],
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
  ["ship", "把本機試用的網站發佈到 Creek 正式環境。"],
  ["migrate-to-creek", "把我現有的 Next.js 專案搬上 Creek，先幫我盤點設定。"],
  ["start", "Can Creek run a daily cron emailer without signing up? Just evaluate feasibility."],
  ["discover", "I'm not sure what to build for my book club yet — ask me simple questions one by one."],
  ["ship", "Publish my local app to production with a persistent database. I need help signing up."],
  ["ship", "The app is already a production project and the local build is green. Deploy the latest commit to prod."],
  ["migrate-to-creek", "I already built a Vite + Hono app locally for another host. Move this existing repo to Creek."],
  ["change", "幫我把現有的報名表加上備註欄位，並安全遷移正式資料庫。"],
  ["operate", "幫我查一下正式資料庫目前總共有幾筆報名資料，再匯出成 JSON。"],
  ["creek-help", "我還不知道怎麼描述需求，可以給我一句用來做投票牆的範例句嗎？"],
  ["resume", "昨天做的那個網站現在打不開了"],
  ["resume", "The link you gave me yesterday says Sandbox Expired."],
  ["resume", "換電腦了，怎麼把網站拿過去繼續做"],
  ["resume", "上次那個報名網站的連結不見了，幫我找回來。"],
  ["change", "剛剛改的我不喜歡，幫我改回之前那樣"],
  ["change", "字太小了，按鈕改成綠色"],
  ["bug-fix", "我剛部署的網站按送出就出現 500 錯誤。"],
  ["creek-help", "你叫我 creek login，那是什麼，要怎麼弄？"],
  ["creek-help", "sandbox 是什麼意思？"],
  ["creek-help", "如何從 agent 開始註冊 Creek？"],
  ["bug-fix", "The deploy returned sandbox_disabled. Explain why, no retries."],
  ["creek-help", "你剛剛做了什麼？我看不懂"],
  ["discover", "完全沒頭緒，想做個小工具但不知道該包含什麼，一步步引導我想清楚。"],
  ["automate", "Push to main should deploy to Creek automatically. Set it up."],
  ["automate", "幫我設定 GitHub Actions，每次推上去就自動部署到 Creek。"],
  ["automate", "I want a Creek preview link on every pull request."],
  ["ship", "Just deploy this repo to Creek production. Do not touch my code."],
  ["ship", "程式不要改，直接幫我部署到正式環境就好。"],
  ["creek-help", "How does Creek decide between creek.toml and wrangler.toml?"],
  ["creek-help", "Creek 的 preview 跟正式環境是共用同一個資料庫嗎？"],
  ["security", "幫我檢查這個網站有沒有資安問題。"],
  ["security", "我的報名網站會不會被駭？大家填的電話會不會外流？"],
  ["security", "Scan my Creek app for security holes. Do not change anything."],
  ["security", "Did I accidentally leave an API key in my site's code?"],
  ["verify", "分享給朋友之前，幫我看一下網站正不正常。"],
  ["verify", "Check that my live page loads and shows the right heading."],
  ["operate", "I need to store my API key for the live Creek project."],
  ["bug-fix", "creek deploy returned error timeout after 2 minutes."],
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
