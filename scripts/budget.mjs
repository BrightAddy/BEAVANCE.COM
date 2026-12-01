import { readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
const dir = "dist/client/_astro";
let scripts = 0,
  beam = 0;
for (const file of await readdir(dir)) {
  if (!file.endsWith(".js")) continue;
  const n = gzipSync(await readFile(dir + "/" + file)).length;
  if (file.startsWith("beam.")) beam += n;
  else scripts += n;
}
console.log(
  "Browser JavaScript (gzip): " +
    scripts +
    " bytes. Lazy WebGL and fallback: " +
    beam +
    " bytes.",
);
if (scripts >= 180000) process.exitCode = 1;
