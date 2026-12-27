import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { verifyMstructProfile } from "../src/core/profile.js";
import { nextProfileVersion } from "../src/core/profile-diff.js";
import { analyze, createSource } from "../cli/analysis.mjs";

const cwd = fileURLToPath(new URL("../", import.meta.url));
const dir = mkdtempSync(join(tmpdir(), "mstruct cli-"));
test.after(() => rmSync(dir, { recursive: true, force: true }));
const path = name => join(cwd, name);
const example = "skills/mstruct/examples/cadence.txt";
const time = "skills/mstruct/examples/take.mstructtime";
const music = readFileSync(path(example), "utf8");
const snapshot = "src/config/official-profile.json";
const profile = await verifyMstructProfile(JSON.parse(readFileSync(path(snapshot))));
function execute(args, input, status = 0) {
  const r = spawnSync(process.execPath, ["cli/main.mjs", ...args], { cwd, input, encoding: "utf8" });
  assert.equal(r.status, status, r.stderr + r.stdout);
  const data = JSON.parse(r.stdout);
  assert.equal(data.ok, status === 0);
  return data;
}

test("CLI compiles, creates exclusively and reads timed, inherited analysis", () => {
  const file = join(dir, "一 首.mstruct");
  const result = execute(["new", file, "--from", example, "--title", "小节"]);
  assert.equal(result.summary.events, 6);
  const saved = readFileSync(file, "utf8");
  assert.match(saved, /小节/);
  assert.equal(execute(["new", file], "", 2).errors[0].code, "EEXIST");
  assert.equal(readFileSync(file, "utf8"), saved);
  const bar = execute(["inspect", file, "--bars", "2", "--json"]).measures[0];
  assert.equal(bar.slots[1].offset, "1/2");
  assert.equal(bar.slots[1].key, "C");
  assert.deepEqual(bar.slots[0].events[0].notes, ["G", "B", "D", "F"]);
  assert.equal(execute(["check", file, "--exact", "--profile", snapshot]).binding, "exact");
  const old = saved.replace(profile.manifest.bundleHash, "sha256:" + "0".repeat(64));
  assert.equal(execute(["check", "-"], old).binding, "compatible");
  assert.equal(execute(["check", "-", "--exact"], old, 2).errors[0].code, "profile-identity-mismatch");
  const nextSeries = nextProfileVersion(profile.manifest.version, "major");
  assert.equal(execute(["check", "-"], old.replace(/rulesets\/\d+\.\d+\.\d+/, `rulesets/${nextSeries}`), 2).errors[0].code, "profile-identity-mismatch");
});

test("rejects incomplete music, keeps bilingual, nonblocking Roman diagnostics", () => {
  const broken = music.replace(",C|I;", ";");
  const file = join(dir, "bad.mstruct");
  assert.equal(execute(["new", file, "--from", "-"], broken, 1).errors[0].code, "meter-mismatch");
  assert.equal(existsSync(file), false);
  const w = execute(["check", "-", "--main"], music.replace("ii6", "ii")).warnings[0];
  assert.equal(w.code, "roman-bass-mismatch");
  assert.ok(w.message.zh && w.message.en);
  assert.equal(execute(["check", "-"], music, 1).errors[0].code, "document-envelope");
  assert.equal(execute(["inspect", "-", "--bars", "3-1"], createSource("", music, profile), 2).errors[0].code, "usage");
  const malformed = JSON.parse(readFileSync(path(snapshot)));
  malformed.files["tags.csv"] += "bad";
  const saved = join(dir, "broken.json");
  writeFileSync(saved, JSON.stringify(malformed));
  assert.equal(execute(["doctor", "--profile", saved], "", 2).ok, false);
});

test("timeline syntax, parent route and ordering checks are distinct", () => {
  const take = readFileSync(path(time), "utf8");
  const parent = join(dir, "parent.mstruct");
  writeFileSync(parent, createSource("", music, profile));
  const args = ["timeline", "check", "-", "--analysis", parent];
  assert.equal(execute(["timeline", "check", time]).summary.routeChecked, false);
  const report = execute(args, take);
  assert.deepEqual(report.summary, { entries: 6, routeChecked: true, events: 6, unset: 0, offRoute: 0 });
  assert.equal(execute(args, take.replace("[500,1]", "[500,2]")).summary.offRoute, 1);
  assert.equal(execute(args, take.replace("500,1", "1700,1"), 1).errors[0].code, "mstructtime-timestamp-order");
  assert.equal(execute(args, take.replace("END_LOOP", "99,4/4,1,end;\nEND_LOOP"), 1).errors[0].code, "mstructtime-loop-source-missing");
});

test("offline rule lookup, chord structure and Roman syntax use compiler definitions", () => {
  assert.equal(execute(["doctor"]).tables, Object.keys(profile.files).length);
  assert.deepEqual(execute(["chord", "C7b9"]).notes, ["C", "E", "G", "Bb", "Db"]);
  assert.deepEqual(execute(["roman", "V65/IV", "--key", "C"]).applied, ["IV"]);
  assert.equal(execute(["roman", "cto7"]).degrees, null);
  assert.equal(execute(["roman", "invalid"], "", 1).errors[0].domain, "roman");
  assert.equal(execute(["chord", "Bad"], "", 1).errors[0].domain, "chord");
  assert.ok(execute(["tags", "PAC", "--category", "cadence"]).rows.some(row => row.token === "<PAC>"));
  assert.ok(execute(["rules", "roman-special", "--find", "Ger"]).rows.length);
});

test("skill examples and notation snippets compile with the shipped rules", () => {
  const read = name => readFileSync(path("skills/mstruct/references/" + name + ".md"), "utf8");
  const snippets = [...(read("write") + read("notation")).replaceAll("\r\n", "\n").matchAll(/```text\n([\s\S]*?)\n```/g)];
  assert.ok(snippets.length >= 5);
  for (const match of snippets) {
    const text = match[1];
    const source = text.startsWith("[COMMENT:")
      ? createSource("", music.replace("C|I", "[/COMMENT:1]C|I"), profile).replace("END_COMMENT", text + "\nEND_COMMENT")
      : createSource("", text, profile);
    const { report } = analyze(source, profile);
    assert.ok(report.ok, JSON.stringify(report.errors));
  }
});

test("installer isolates copies and preserves previous skills before linking", () => {
  const dest = join(dir, ".agents", "skills", "mstruct");
  function install(...args) {
    const r = spawnSync(process.execPath, ["cli/install.mjs", "--home", dir, ...args], { cwd, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    return JSON.parse(r.stdout.slice(r.stdout.indexOf("{")));
  }
  install();
  assert.equal(readFileSync(join(dest, "CLI_PATH.txt"), "utf8").trim(), path("cli/main.mjs"));
  writeFileSync(join(dest, "SKILL.md"), "user copy");
  const { backup } = install("--link");
  assert.equal(readFileSync(join(backup, "SKILL.md"), "utf8"), "user copy");
  assert.equal(realpathSync(dest), realpathSync(path("skills/mstruct")));
  assert.ok(install("--link").unchanged);
  const copy = install();
  assert.equal(realpathSync(copy.backup), realpathSync(path("skills/mstruct")));
  assert.ok(existsSync(join(dest, "CLI_PATH.txt")));
});
