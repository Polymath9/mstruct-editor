import { build } from "vite";
import { chmod, copyFile } from "node:fs/promises";

// The CLI has the same verified snapshot and compiler as this desktop build.
const dir = "desktop/generated/cli";
await build({
  configFile: false, publicDir: false,
  build: { ssr: "cli/main.mjs", target: "node22", outDir: dir, emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "mstruct.mjs" } } },
});
await copyFile("cli/mstruct", dir + "/mstruct");
await chmod(dir + "/mstruct", 0o755);
