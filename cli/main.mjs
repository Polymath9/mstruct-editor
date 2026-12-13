import { parseArgs } from "node:util";
import { readFileSync, writeFileSync } from "node:fs";
import { verifyMstructProfile } from "../src/core/profile.js";
import builtin from "../src/config/official-profile.json" with { type: "json" };
import pkg from "../package.json" with { type: "json" };
import { analyze, createSource, inspect, timeline } from "./analysis.mjs";
import { lookup, symbol } from "./lookup.mjs";

const help = [
  "MStruct CLI " + pkg.version + " | 离线检查 / Offline checks",
  "doctor                                      环境 / runtime",
  "check FILE [--main]                         文档或纯 MAIN / document or raw MAIN",
  "new FILE [--title TEXT] [--from MAIN_FILE]   新建，不覆盖 / create only",
  "inspect FILE [--bars 1-8]                   小节 / measures",
  "timeline check TIME_FILE [--analysis FILE]  时间轴，可核对父谱 / timeline, optional parent",
  "chord SYMBOL                                和弦 / chord",
  "roman SYMBOL [--key C]                      罗马数字 / Roman",
  "tags [QUERY] [--category form] [--offset N] 标签 / tags",
  "rules [TABLE] [--find TEXT] [--offset N]    规则表 / rule tables",
  "--profile FILE  指定规则包 JSON / verified profile JSON",
  "--exact         要求精确绑定 / require exact document binding",
  "--json          输出 JSON（默认）/ JSON output (default)",
  "输入可用 - 读取 UTF-8 标准输入 / Use - for UTF-8 stdin.",
].join("\n");

const commands = {
  doctor: [0, 0], check: [1, 1, "main", "exact"], new: [1, 1, "title", "from"],
  inspect: [1, 1, "bars", "exact"], timeline: [2, 2, "analysis", "exact"],
  chord: [1, 1], roman: [1, 1, "key"], tags: [0, 1, "category", "offset"], rules: [0, 1, "find", "offset"],
};

function requireArg(valid) {
  if (!valid) throw Object.assign(new Error(), { code: "usage" });
}

function input(path) {
  const data = readFileSync(path === "-" ? 0 : path);
  return new TextDecoder("utf-8", { fatal: true }).decode(data);
}

async function run(args) {
  const options = Object.fromEntries(["json", "main", "exact", "help"].map(k => [k, { type: "boolean" }]));
  for (const name of ["profile", "title", "from", "bars", "analysis", "key", "category", "find", "offset"]) {
    options[name] = { type: "string" };
  }
  const { positionals: [cmd, ...params], values: flags } = parseArgs({ args, options, allowPositionals: true });
  if (flags.help || !args.length || cmd === "help") return { help };
  requireArg(Object.hasOwn(commands, cmd));
  const [min, max, ...allowed] = commands[cmd];
  requireArg(params.length >= min && params.length <= max && Object.keys(flags).every(k =>
    ["json", "profile", ...allowed].includes(k) && flags[k] !== ""));
  const [file, timeFile] = params;
  requireArg(flags.profile !== "-" && (!flags.exact || (!flags.main && (cmd !== "timeline" || flags.analysis))));
  const profile = await verifyMstructProfile(flags.profile ? JSON.parse(input(flags.profile)) : builtin);
  const { formatVersion, profileId, bundleHash } = profile.manifest;
  const identity = { formatVersion, profileId, bundleHash };
  const reply = result => ({ profile: identity, ...result });
  switch (cmd) {
    case "doctor":
      return reply({ runtime: process.versions.node, platform: process.platform, tables: Object.keys(profile.files).length });
    case "chord":
    case "roman":
      return reply(symbol(cmd, file, flags.key ?? "C", profile));
    case "rules":
    case "tags": {
      const offset = Number(flags.offset ?? 0);
      requireArg(Number.isSafeInteger(offset) && offset >= 0);
      const tags = cmd === "tags";
      return reply(lookup(profile, tags, tags ? flags.category : file, tags ? file : flags.find, offset));
    }
    case "new": {
      requireArg(/\.mstruct$/i.test(file) && !/[{}\r\n]/.test(flags.title ?? ""));
      const main = flags.from ? input(flags.from) : "{BN:1}{TS:adlib}{D:1}X;";
      const source = createSource(flags.title ?? "", main, profile, pkg.version);
      const { report } = analyze(source, profile);
      if (report.ok) writeFileSync(file, source, { flag: "wx" });
      return reply({ ...report, template: !flags.from, created: report.ok ? file : null });
    }
    case "timeline": {
      requireArg(file === "check" && !(timeFile === "-" && flags.analysis === "-"));
      const parent = flags.analysis && analyze(input(flags.analysis), profile, flags);
      if (parent && !parent.report.ok) return reply({ ...parent.report, failedInput: "analysis" });
      return reply({ analysis: parent?.report, ...timeline(input(timeFile), parent?.result) });
    }
    default: {
      const { result, report } = analyze(input(file), profile, flags);
      if (cmd === "inspect" && report.ok) {
        let range;
        if (flags.bars) {
          requireArg(/^\d+(?:-\d+)?$/.test(flags.bars));
          const [first, last = first] = flags.bars.split("-").map(Number);
          requireArg(first <= last && Number.isSafeInteger(last));
          range = [first, last];
        }
        report.measures = inspect(result, range);
      }
      return reply(report);
    }
  }
}

const args = process.argv.slice(2);
let output;
try {
  output = { ok: true, errors: [], warnings: [], ...await run(args) };
  process.exitCode = output.ok ? 0 : 1;
} catch (error) {
  const code = error.code ?? (error instanceof SyntaxError ? "invalid-json" : "cli-failure");
  const usage = code === "usage" || code.startsWith("ERR_PARSE_ARGS");
  output = { ok: false, errors: [{ code, details: error.details, path: error.path }], warnings: [],
    ...(usage && { help }) };
  process.exitCode = 2;
}
if (output.help && output.ok && !args.includes("--json")) console.log(output.help);
else console.log(JSON.stringify({ schema: 1, version: pkg.version, ...output }));
