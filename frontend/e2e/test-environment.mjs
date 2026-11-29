import { fork } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";

export default async function startTestEnvironment() {
  // Run the real HTTP services outside Playwright's test-module loader.
  const file = fileURLToPath(new URL("./start-services.mjs", import.meta.url));
  const server = fork(file, [], { execArgv: [], stdio: ["ignore", "inherit", "inherit", "ipc"] });
  const stopped = once(server, "exit");
  await Promise.race([
    once(server, "message"),
    stopped.then(([code]) => { throw new Error("Test services exited during startup (" + code + ")."); }),
  ]);
  return async () => {
    if (server.connected) server.disconnect();
    await stopped;
  };
}
