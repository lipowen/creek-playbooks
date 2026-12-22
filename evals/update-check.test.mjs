import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { checkForUpdate, isNewer, readVersion, updateSteps } from "../skills/creek-mode/scripts/update-check.mjs";

const skill = (version) => `---\nname: creek-mode\nmetadata:\n  version: "${version}"\n---\n\n# Creek Mode\n`;
const lock = JSON.stringify({ skills: { "creek-mode": { source: "lipowen/creek-playbooks" } } });
const temp = () => realpathSync(mkdtempSync(join(tmpdir(), "update-check-")));

function install(path = ".claude/skills/creek-mode") {
  const root = temp();
  const skillDir = join(root, path);
  mkdirSync(skillDir, { recursive: true });
  writeFileSync(join(skillDir, "SKILL.md"), skill("0.4.0"));
  return { root, skillDir, cacheDir: join(temp(), "cache") };
}

test("compares versions as numbers and ignores a version outside the frontmatter", () => {
  assert.equal(isNewer("0.10.0", "0.9.9"), true);
  assert.equal(isNewer("0.4.0", "0.4.0"), false);
  assert.equal(isNewer("0.4.0", "1.0.0"), false);
  assert.equal(readVersion("404: Not Found"), undefined);
  assert.equal(readVersion("# Doc\n  version: 9.9.9\n"), undefined);
});

test("reports a newer version once a day, with the command for a project install", async () => {
  const { root, skillDir, cacheDir } = install();
  writeFileSync(join(root, "skills-lock.json"), lock);
  const before = readdirSync(root, { recursive: true }).sort();
  let requests = 0;
  const run = (now) => checkForUpdate({ skillDir, cacheDir, now, fetchSkill: async () => (requests++, skill("0.5.0")) });
  assert.deepEqual(await run(), {
    installed: "0.4.0", latest: "0.5.0", folder: root, commands: ["npx -y skills update creek-mode creek-help -y -p"],
  });
  assert.equal(await run(), null);
  assert.equal(requests, 1);
  assert.equal((await run(Date.now() + 25 * 60 * 60 * 1000)).latest, "0.5.0");
  assert.deepEqual(readdirSync(root, { recursive: true }).sort(), before);
});

test("stays quiet when current, ahead or answered with something else", async () => {
  for (const answer of [skill("0.4.0"), skill("0.3.0"), "", "<html>login</html>"]) {
    assert.equal(await checkForUpdate({ ...install(), fetchSkill: async () => answer }), null);
  }
});

test("a failed request is not repeated the same day", async () => {
  const target = install();
  await assert.rejects(checkForUpdate({ ...target, fetchSkill: async () => { throw new Error("offline"); } }));
  assert.equal(await checkForUpdate({ ...target, fetchSkill: async () => assert.fail("asked again") }), null);
});

test("names the update command for each kind of install", () => {
  const home = temp();
  const plugin = install("plugins/cache/creek-playbooks/creek-playbooks/0.4.0/skills/creek-mode");
  assert.match(updateSteps(plugin.skillDir, home, "").commands.at(-1), /^claude plugin update/);

  const checkout = install("skills/creek-mode");
  for (const name of [".git", ".claude-plugin"]) mkdirSync(join(checkout.root, name));
  assert.deepEqual(updateSteps(checkout.skillDir, home, ""), { folder: checkout.root, commands: ["git pull"] });

  const other = install();
  assert.match(updateSteps(other.skillDir, home, "").docs, /install\.md#update$/);
  mkdirSync(join(home, ".agents"));
  writeFileSync(join(home, ".agents", ".skill-lock.json"), lock);
  assert.match(updateSteps(other.skillDir, home, "").commands[0], / -g$/);
});
