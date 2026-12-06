import { cp, readdir, mkdtemp, rename, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const src = path.join(root, "src");
for (const file of await readdir(src, { recursive: true })) {
  if (file.endsWith(".js")) execFileSync(process.execPath, ["--check", path.join(src, file)]);
}
const out = path.join(root, "dist");
const staging = await mkdtemp(path.join(root, ".build-"));
try {
  await cp(src, staging, { recursive: true });
  await rm(out, { recursive: true, force: true });
  await rename(staging, out);
} finally { await rm(staging, { recursive: true, force: true }); }
console.log("Built backend/dist/server.js and bundled seed illustrations.");
