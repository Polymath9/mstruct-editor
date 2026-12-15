const fs = require("node:fs/promises");
const path = require("node:path");
const { validName, assertVacant, safePath } = require("./library-paths.cjs");

// Use an exclusive destination and never replace existing user files.
async function copyIndependent({ root, source, folder, timelines, media }) {
  const score = path.basename(source);
  if (!validName(folder) || folder.toLowerCase() === "rules" || !validName(score) || !/\.mstruct$/i.test(score)) throw Error("library-name");
  if (!Array.isArray(timelines) || !timelines.every(n => validName(n) && /\.mstructtime$/i.test(n))) throw Error("library-timeline");
  const base = path.dirname(source), target = await assertVacant(root, folder);
  const files = new Set([score, ...timelines]);
  if (media) {
    const stems = new Set([...files].map(f => path.parse(f).name.toLowerCase()));
    for (const name of await fs.readdir(base)) {
      if (/\.(wav|mp3|mp4)$/i.test(name) && stems.has(path.parse(name).name.toLowerCase())) files.add(name);
    }
  }
  const sources = [];
  for (const name of files) {
    const file = await safePath(base, name);
    if (!(await fs.lstat(file)).isFile()) throw Error("library-path");
    sources.push(file);
  }
  await fs.mkdir(target);
  const created = [];
  try {
    for (const file of sources) {
      const destination = await safePath(root, folder + "/" + path.basename(file));
      await fs.copyFile(file, destination, fs.constants.COPYFILE_EXCL);
      created.push(destination);
    }
  } catch (error) {
    for (const file of created) await fs.unlink(file).catch(() => {});
    await fs.rmdir(target).catch(() => {});
    throw error;
  }
  return { folder, count: created.length };
}
module.exports = { copyIndependent };
