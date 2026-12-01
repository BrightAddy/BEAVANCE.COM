import {
  readFile,
  writeFile,
  readdir,
  mkdir,
  copyFile,
} from "node:fs/promises";
import { extname } from "node:path";
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
  ".txt": "text/plain",
};
const assets = {};
async function walk(dir, prefix = "") {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const next = dir + "/" + entry.name,
      path = prefix + "/" + entry.name;
    if (entry.isDirectory()) await walk(next, path);
    else
      assets[path] = [
        mime[extname(next)] || "application/octet-stream",
        (await readFile(next)).toString("base64"),
      ];
  }
}
await walk("dist/client");
await mkdir("dist/server", { recursive: true });
await mkdir("dist/.openai", { recursive: true });
const handler = await readFile("server/inquiry.mjs", "utf8");
const worker = (await readFile("server/worker.mjs", "utf8"))
  .replace(/^import .*\n/, "")
  .replace("__BEAVANCE_FILES__", () => JSON.stringify(assets));
await writeFile("dist/server/index.js", handler + "\n" + worker);
await copyFile(".openai/hosting.json", "dist/.openai/hosting.json");
console.log(
  "Packaged " +
    Object.keys(assets).length +
    " assets for the inquiry-enabled Worker.",
);
