const path = require("node:path");
const fs = require("node:fs/promises");
const { readFileSync, writeFileSync, renameSync, unlinkSync } = require("node:fs");
const { randomUUID } = require("node:crypto");
const { createLibraryStore } = require("./library-store.cjs");
const { validName, safePath, assertVacant } = require("./library-paths.cjs");

const inside = (root, file) => {
  const rel = path.relative(root, file);
  return rel !== ".." && !rel.startsWith(".." + path.sep) && !path.isAbsolute(rel);
};
const entry = root => ({ id: randomUUID(), root, name: path.basename(root) || root, archive: false, pinned: false, view: {} });

function readList(file) {
  try {
    const saved = JSON.parse(readFileSync(file, "utf8"));
    if (saved.version === 2 && Array.isArray(saved.projects) && saved.projects.every(p => p.id && p.name && path.isAbsolute(p.root))) return saved;
    if (!saved.version && saved.root && path.isAbsolute(saved.root)) {
      const project = { ...entry(saved.root), archive: true };
      return { version: 2, current: project.id, projects: [project] };
    }
    throw Error("library-state");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
    return { version: 2, current: null, projects: [] };
  }
}

function createProjects({ userData, dialog, window, shell, copy, changed }) {
  const file = path.join(userData, "library.json");
  let data, store;
  const list = () => data ??= readList(file);
  const find = id => list().projects.find(p => p.id === id);
  const current = () => find(list().current);
  const owner = filePath => filePath && list().projects.find(p => inside(p.root, filePath));
  function save(next) {
    const tmp = file + "." + randomUUID() + ".tmp";
    try {
      writeFileSync(tmp, JSON.stringify(next), { flag: "wx" });
      renameSync(tmp, file);
    } catch (error) {
      try { unlinkSync(tmp); } catch {}
      throw error;
    }
    data = next;
  }
  async function available(p) {
    try {
      const info = await fs.lstat(p.root);
      return info.isDirectory() && !info.isSymbolicLink() && !path.relative(await fs.realpath(p.root), p.root);
    } catch { return false; }
  }
  async function openStore(p) {
    if (!await available(p)) throw Error("library-offline");
    if (store?.root === p.root) return store;
    const candidate = createLibraryStore(p.root);
    await candidate.load();
    return candidate;
  }
  async function active() {
    const p = current();
    if (!p) return null;
    return store = await openStore(p);
  }
  async function forFile(filePath) {
    const p = owner(filePath);
    if (!p) return null;
    const candidate = await openStore(p);
    await safePath(p.root, candidate.relativeOf(filePath));
    return { project: p, store: candidate };
  }
  function activate(target) {
    if (!target) return;
    const p = find(target.project.id);
    if (p?.root !== target.store.root) throw Error("library-stale");
    if (list().current !== p.id) {
      save({ ...list(), current: p.id });
      changed();
    }
    store = target.store;
  }
  async function describe() {
    const { projects, current } = list();
    return { current, projects: await Promise.all(projects.map(async p => ({ ...p, offline: !await available(p) }))) };
  }
  function remember({ id, folder, song, technique }) {
    if (!find(id) || ![folder, song, technique].every(v => typeof v === "string" && v.length <= 32768)) return;
    save({ ...list(), projects: list().projects.map(p => p.id === id ? { ...p, view: { folder, song, technique } } : p) });
  }
  function checkRoot(root, except) {
    if (path.parse(root).root === root || inside(root, userData) || inside(userData, root)) throw Error("library-path");
    if (list().projects.some(p => p.id !== except && (inside(p.root, root) || inside(root, p.root)))) throw Error("library-nested");
  }
  async function manage({ action, id, name } = {}, dropped) {
    const next = structuredClone(list()), items = next.projects;
    let p = items.find(item => item.id === id), candidate;
    if (action === "add" || action === "new" || action === "locate") {
      if (action === "locate" && !p) throw Error("library-select");
      const title = action === "new" ? copy("选择新项目库的上级目录", "Choose a parent folder") : copy("选择项目库目录", "Choose a library folder");
      const selected = dropped || (await dialog.showOpenDialog(window(), { title, properties: ["openDirectory"] })).filePaths[0];
      if (!selected) return { cancelled: true };
      let root = await fs.realpath(selected);
      if (action === "new") {
        if (!validName(name)) throw Error("library-name");
        root = await assertVacant(root, name);
      }
      checkRoot(root, action === "locate" ? id : null);
      if (action === "new") await fs.mkdir(root);
      if (action === "locate") p.root = root;
      else { p = entry(root); items.push(p); }
      candidate = await openStore(p);
      next.current = p.id;
    } else {
      if (!p) throw Error("library-select");
      const index = items.indexOf(p);
      switch (action) {
        case "switch": candidate = await openStore(p); next.current = id; break;
        case "reveal":
          if (!await available(p) || await shell.openPath(p.root)) throw Error("library-offline");
          return { unchanged: true };
        case "rename":
          if (!validName(name)) throw Error("library-name");
          p.name = name; break;
        case "archive": p.archive = !p.archive; break;
        case "pin": p.pinned = !p.pinned; break;
        case "up": case "down": {
          const dest = index + (action === "up" ? -1 : 1);
          if (items[dest]?.pinned === p.pinned) [items[index], items[dest]] = [items[dest], p];
          break;
        }
        case "remove":
          items.splice(index, 1);
          if (next.current === id) next.current = null;
          break;
        default: throw Error("library-action");
      }
    }
    items.sort((a, b) => Number(b.pinned) - Number(a.pinned));
    save(next);
    store = candidate ?? (current()?.root === store?.root ? store : null);
    changed();
    return { current: next.current };
  }
  return { current, owner, active, forFile, activate, describe, remember, manage, openStore, find };
}
module.exports = { createProjects, inside };
