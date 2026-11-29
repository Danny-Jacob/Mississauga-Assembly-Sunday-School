import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const children = [
  spawn(process.execPath, ["--watch", "src/server.js"], {
    cwd: at("../backend/"),
    stdio: "inherit",
  }),
  spawn(process.execPath, ["node_modules/vite/bin/vite.js"], {
    cwd: at("../frontend/"),
    stdio: "inherit",
  }),
];
let stopping = false;
function finish(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) child.kill();
  process.exitCode = code;
}
for (const child of children) {
  child.on("error", (e) => {
    console.error(e.message);
    finish(1);
  });
  child.on("exit", (code) => finish(code || 0));
}
for (const s of ["SIGINT", "SIGTERM"]) process.once(s, () => finish(0));
