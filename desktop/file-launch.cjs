const path = require("node:path");
const fs = require("node:fs/promises");

function launchPath(argv, cwd) {
  const file = argv.slice(1).find(arg => typeof arg === "string" && !arg.startsWith("-") && /\.mstruct$/i.test(arg));
  return file ? path.resolve(cwd, file) : null;
}

// Native paths stay here. The renderer only asks for the next pending request.
function setupFileLaunch({ app, ipcMain, assertTrustedSender, window, currentPath, open, dropFolder, dialog, tr }) {
  const pending = [];
  function push(file, drop = false) {
    if (!file || !path.isAbsolute(file)) return;
    pending.push({ file, drop });
    window()?.webContents.send("mstruct:launch-ready");
  }
  push(launchPath(process.argv, process.cwd()));
  app.on("second-instance", (_event, args, cwd) => {
    const win = window();
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.show(); win.focus();
    }
    push(launchPath(args, cwd));
  });
  ipcMain.on("mstruct:drop", (event, file) => {
    assertTrustedSender(event);
    if (typeof file === "string") push(file, true);
  });
  ipcMain.handle("mstruct:launch-next", async event => {
    assertTrustedSender(event);
    const request = pending.shift();
    if (!request) return null;
    try {
      const { file, drop } = request;
      if (currentPath() && !path.relative(currentPath(), file)) return { cancelled: true };
      if (drop && (await fs.stat(file)).isDirectory()) {
        const answer = await dialog.showMessageBox(window(), { message: tr("dropFolder"), detail: file,
          buttons: [tr("addLibrary"), tr("cancel")], defaultId: 0, cancelId: 1, noLink: true });
        if (answer.response !== 0) return { cancelled: true };
        const result = await dropFolder(file);
        return { ...result, folder: !result.cancelled };
      }
      if (!/\.mstruct$/i.test(file)) throw Error("library-format");
      return await open(file);
    } catch (error) {
      dialog.showErrorBox(tr("openDocument"), tr(error.message === "library-nested" ? "nested" : "launchError") + "\n" + request.file);
      return { cancelled: true };
    }
  });
}
module.exports = { launchPath, setupFileLaunch };
