import { access, cp, lstat, mkdir, mkdtemp, readFile, realpath, rename, rmdir, symlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

const here = dirname(fileURLToPath(import.meta.url));
const exists = path => lstat(path).catch(error => {
  if (error.code === "ENOENT") return null;
  throw error;
});

async function install() {
  const { values } = parseArgs({ options: { link: { type: "boolean" }, home: { type: "string" } } });
  const source = resolve(here, "../skills/mstruct");
  const bundled = !!await exists(join(here, "mstruct.mjs"));
  const cli = bundled ? process.platform === "win32" ? resolve(here, "../../mstruct.cmd") : join(here, "mstruct")
    : join(here, "main.mjs");
  const root = resolve(values.home ?? homedir(), ".agents");
  const dest = join(root, "skills", "mstruct");
  if (values.link && bundled) throw Error("仅源码支持链接 / Link from the source checkout only.");
  await readFile(join(source, "SKILL.md"));
  await access(cli);
  await mkdir(dirname(dest), { recursive: true });
  const current = await exists(dest);
  if (values.link && current?.isSymbolicLink() && await realpath(dest).catch(() => "") === await realpath(source)) {
    return { dest, source, mode: "linked", unchanged: true };
  }
  // Backups and staging live outside the discovery tree. Never edit through a junction.
  const stage = await mkdtemp(join(root, "mstruct-install-"));
  const next = join(stage, "next");
  const backup = current && join(stage, "previous");
  if (values.link) await symlink(source, next, process.platform === "win32" ? "junction" : "dir");
  else {
    await cp(source, next, { recursive: true, errorOnExist: true, force: false, verbatimSymlinks: true });
    await writeFile(join(next, "CLI_PATH.txt"), cli + "\n", { flag: "wx" });
  }
  if (backup) await rename(dest, backup);
  try {
    await rename(next, dest);
  } catch (error) {
    if (backup && !await exists(dest)) await rename(backup, dest);
    throw error;
  }
  if (!backup) await rmdir(stage);
  return { dest, source, mode: values.link ? "linked" : "copy", backup, cli };
}

try {
  console.log("安装成功 / Installed", JSON.stringify(await install(), null, 2));
} catch (error) {
  console.error("安装失败 / Installation failed", error.message);
  process.exitCode = 1;
}
