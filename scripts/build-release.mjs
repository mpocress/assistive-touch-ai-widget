import { spawnSync } from "node:child_process";
import { createWriteStream, mkdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const archiver = require("archiver");

const __dirname = dirname(fileURLToPath(import.meta.url));
const extDir = resolve(__dirname, "..");

const manifest = JSON.parse(readFileSync(resolve(extDir, "manifest.json"), "utf8"));
const { version } = manifest;

console.log("Building extension...");
const build = spawnSync("npm", ["run", "build"], {
  cwd: extDir,
  stdio: "inherit",
  shell: true,
});
if (build.status !== 0) {
  console.error("Build failed.");
  process.exit(1);
}

const releaseDir = resolve(extDir, "release");
mkdirSync(releaseDir, { recursive: true });
const zipPath = resolve(releaseDir, `assistive-touch-ai-widget-v${version}.zip`);

const output = createWriteStream(zipPath);
const archive = archiver("zip", { zlib: { level: 9 } });

output.on("close", () => {
  console.log(`Created: ${zipPath}`);
  console.log(`Size: ${(archive.pointer() / 1024).toFixed(1)} KB`);
});

archive.on("error", (err) => {
  throw err;
});

archive.pipe(output);
archive.file(resolve(extDir, "manifest.json"), { name: "manifest.json" });
archive.file(resolve(extDir, "LICENSE"), { name: "LICENSE" });
archive.file(resolve(extDir, "README.md"), { name: "README.md" });
archive.directory(resolve(extDir, "dist"), "dist");
await archive.finalize();
