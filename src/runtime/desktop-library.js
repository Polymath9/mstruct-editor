import { createLibraryBrowser } from "../ui/library-browser.js";
import { buildLibraryIndex, searchLibrary, renameLibraryAnalysis, validateLibraryName, validateLibraryPackage } from "../core/library-index.js";
import { createEmptyMetadata, serializeMstructDocument } from "../core/mstruct-document.js";
import { serializeSearchVocabulary, deserializeSearchVocabulary } from "../core/profile-search.js";
import { AUTHORING_APP_VERSION } from "./authoring-version.js";
import { getEmbeddedMstructProfile } from "./embedded-profile.js";
import { prepareLibraryMigration } from "../core/library-migration.js";
import { libraryCopy } from "../ui/library-copy.js";

export function setupDesktopLibrary({ api, profiles, locale, session, copyInfo, onLeave, onOpen, stopPlayback, search, errorMessage }) {
  if (!api?.libraryScan) return null;
  let snapshot = null, index = { entries: [], families: [] }, folder = "", busy = false;
  let current, requested = false, draining = false, launched = false;
  const c = (key, values) => libraryCopy(locale(), key, values);
  async function reload() {
    snapshot = null; index = { entries: [], families: [] };
    const catalog = await api.libraryProjects();
    ui.projects.set(catalog);
    current = catalog.projects.find(p => p.id === catalog.current);
    folder = current?.view?.folder ?? "";
    ui.reset(current?.view); ui.show();
    if (current?.offline) { ui.update({ unavailable: current.root }); ui.message("library-offline", {}, true); return; }
    if (current) await rescan();
  }
  const home = () => run(async () => {
    if ((await api.libraryLeave()).cancelled) return;
    onLeave(); stopPlayback(); await reload();
  });
  async function manage(request) {
    const managing = request.action === "manage";
    do {
      if (managing) request = await ui.projects.manage();
      if (!request) return;
      const { action, name } = request;
      if (action === "new" || action === "rename") {
        request.name = await ui.name(action, name);
        if (!request.name) continue;
      }
      if (action === "remove" && !await ui.projects.notice("remove", name + " · " + c("removeHint"), true)) continue;
      const result = await api.libraryManage(request);
      if (result.cancelled || result.unchanged) continue;
      if (["pin", "up", "down", "rename"].includes(action)) {
        ui.projects.set(await api.libraryProjects());
      } else { await reload(); return; }
    } while (managing);
  }
  async function addCopy() {
    const info = copyInfo();
    if (info.dirty) return ui.projects.notice("addCopy", c("saveFirst"));
    const dest = await ui.projects.destination(await api.libraryProjects(), info.name);
    if (!dest) return;
    try {
      const result = await api.libraryCopy({ ...dest, timelines: info.timelines });
      await ui.projects.notice("addCopy", c("copied", result));
    } catch (error) {
      const code = error.message.match(/library-(exists|name|offline|timeline|stale)/)?.[0];
      await ui.projects.notice("addCopy", c(code ?? "library-copy"));
    }
  }
  function remember() {
    if (current) void api.libraryView({ id: current.id, folder, ...ui.query() }).catch(error => ui.error(error));
  }
  const ui = createLibraryBrowser({ locale, actions: {
    home,
    project: request => run(() => manage(request)),
    scan: () => run(() => rescan()), rebuild: () => run(() => rescan(true)),
    migrate: () => run(async () => {
      await rescan();
      const bundled = await getEmbeddedMstructProfile();
      const available = (await profiles.state()).installed;
      const identity = await ui.migrationTarget(available, bundled.manifest);
      if (!identity) return;
      const target = await profiles.resolve({ ...identity, formatVersion: identity.formatVersion });
      ui.message("migrationChecking");
      const plan = await prepareLibraryMigration(snapshot.files, target, AUTHORING_APP_VERSION);
      if (!await ui.migrationPlan(plan, errorMessage)) { render(); return; }
      ui.message("migrationWriting");
      const changes = plan.records.filter(record => record.status === "ready");
      const result = await api.libraryMigrate({ root: snapshot.root, profile: target, changes });
      if (result.cancelled) { render(); return; }
      await rescan(true);
      ui.message("migrationDone", { count: result.written, backup: result.backup });
    }),
    search: () => { render(); remember(); }, navigate: path => { folder = path; render(); remember(); }, parent: () => { folder = folder.includes("/") ? folder.slice(0, folder.lastIndexOf("/")) : ""; render(); remember(); },
    open: entry => run(async () => {
      ui.hide();
      if (await session().openLibrary(entry.path)) { onOpen(); if (ui.query().technique.trim()) search(ui.query().technique); }
      else ui.show();
    }),
    folder: () => run(async () => { const name = await ui.name("folder"); if (name === null) return; validateLibraryName(name); await api.libraryFolder({ parent: folder, name }); await rescan(); }),
    analysis: () => run(async () => {
      if (!folder) { ui.message("selectFolder"); return; }
      const name = await ui.name("analysis"); if (name === null) return; validateLibraryName(name);
      const profile = await profiles.recommended();
      const text = serializeMstructDocument({ main: "", comments: [], metadata: { ...createEmptyMetadata(), versionName: name,
        mstructFormatVersion: "1", mstructProfileId: profile.manifest.profileId, mstructProfileHash: profile.manifest.bundleHash, authoringAppVersion: AUTHORING_APP_VERSION } });
      const result = await api.libraryCreate({ folder, name, text });
      if (result.cancelled) return;
      await rescan(); ui.hide();
      if (await session().openLibrary(result.path)) onOpen(); else ui.show();
    }),
    rename: (path, isFolder) => rename(path, isFolder),
    fix: entry => rename(entry.path, false, entry.metadata.versionName),
    trash: path => run(async () => { const result = await api.libraryTrash(path); if (!result.cancelled) await rescan(); }),
    import: () => run(async () => {
      ui.message("validating"); const bundle = await api.libraryPrepare(); if (bundle.cancelled) return;
      try {
        await validateLibraryPackage(bundle.texts, bundle.catalog);
        const plan = await api.libraryPlan(bundle.token), decisions = await ui.importPlan(plan);
        if (decisions === null) return;
        const result = await api.libraryApply({ token: bundle.token, decisions }); if (result.cancelled) return;
        onLeave(); await rescan(); ui.message("importDone", { count: result.written });
      } finally { await api.libraryCancel(); }
    }),
    status: () => snapshot && ui.states(snapshot.state),
  } });
  api.onCommand?.(command => {
    if (command === "return-library" && !ui.visible) void home();
    if (command === "add-library-copy" && !ui.visible) void run(addCopy);
  });
  async function drain() {
    if (busy || draining || !requested) return;
    if (session().opening || document.querySelector("dialog[open]")) { setTimeout(drain, 150); return; }
    draining = true;
    try {
      do {
        requested = false;
        const next = await api.nextLaunch();
        if (!next) continue;
        requested = true;
        if (next.cancelled) continue;
        if (next.folder) { onLeave(); stopPlayback(); await run(reload); }
        else if (await session().openPrepared(next) === false) await ui.projects.notice("open", c("library-open"));
      } while (requested && !busy);
    } catch (error) { ui.error(error); }
    finally { draining = false; }
  }
  async function run(operation) {
    if (busy) return;
    busy = true; ui.busy(true);
    try { return await operation(); } catch (error) { ui.error(error); } finally { busy = false; ui.busy(false); void drain(); }
  }
  async function rescan(rebuild = false) {
    snapshot = await api.libraryScan();
    if (current?.archive && !snapshot.state.snapshot && api.libraryExtracted) {
      const extracted = await api.libraryExtracted();
      if (extracted) {
        await validateLibraryPackage(extracted.texts, extracted.catalog, { modified: extracted.modified });
        await api.libraryAdopt(extracted.token);
        snapshot = await api.libraryScan();
      }
    }
    for (const bundle of await api.libraryRules()) await profiles.install(bundle);
    const resolutions = new Map();
    index = await buildLibraryIndex({ files: snapshot.files, sources: snapshot.state.sources, cached: rebuild ? null : deserializeSearchVocabulary(snapshot.cache),
      resolveProfile: identity => { const key = JSON.stringify(identity); if (!resolutions.has(key)) resolutions.set(key, profiles.resolveForIndex(identity)); return resolutions.get(key); },
      onProgress: (done, total) => ui.message("indexing", { done, total }) });
    await api.libraryCache({ root: snapshot.root, value: serializeSearchVocabulary(index) });
    if (folder && !snapshot.folders.includes(folder)) folder = "";
    render();
  }
  function render() {
    const result = searchLibrary(index, ui.query());
    if (!result.ok) {
      ui.update({ root: snapshot?.root, archive: current?.archive, folder, folders: [], entries: [] });
      ui.message("error", { message: errorMessage(result.errors[0]) }, true); return;
    }
    const searching = Boolean(ui.query().song.trim() || ui.query().technique.trim());
    const descendants = snapshot?.folders.filter(path => path.startsWith(folder ? `${folder}/` : "") && !path.slice(folder ? folder.length + 1 : 0).includes("/")) ?? [];
    const entries = result.entries.filter(entry => searching || (entry.path.includes("/") ? entry.path.slice(0, entry.path.lastIndexOf("/")) : "") === folder);
    ui.update({ root: snapshot?.root, archive: current?.archive, snapshot: snapshot?.state.snapshot, folder, folders: searching ? [] : descendants, entries });
    const errors = index.entries.filter(entry => entry.status !== "ready").length;
    ui.message(errors ? "ready" : "readyAll", { total: index.entries.length, errors, ready: index.entries.length - errors });
  }
  async function rename(path, isFolder, fixedName) {
    return run(async () => {
      const file = snapshot.files.find(file => file.path === path);
      const initial = isFolder ? path.split("/").at(-1) : index.entries.find(entry => entry.path === path)?.metadata?.versionName ?? "";
      const name = fixedName ?? await ui.name("rename", initial); if (name === null) return; validateLibraryName(name);
      const result = await api.libraryRename({ path, folder: isFolder, name, text: isFolder ? undefined : renameLibraryAnalysis(file.text, name) });
      if (result.cancelled) return;
      if (isFolder && folder === path) folder = result.path;
      await rescan();
    });
  }
  return {
    get visible() { return ui.visible; },
    async start() {
      api.onLaunch(() => { requested = true; void drain(); });
      requested = true;
      await drain();
      if (!launched && !ui.visible) await run(reload);
    },
    refreshLocale() { ui.refreshLocale(); },
    opened() { launched = true; ui.hide(); onOpen(); },
    async saved() {
      const state = await api.libraryState();
      if (!state?.managed) return;
      current = state;
      await run(() => rescan());
    },
  };
}
