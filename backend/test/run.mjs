import { spawn } from "node:child_process";
import { once } from "node:events";
import { testReplica } from "./replica.js";
const replica = await testReplica();
try {
  const suite = spawn(process.execPath, ["--test", "test/*.test.js"], {
    stdio: "inherit",
    windowsHide: true,
    env: { ...process.env, MONGODB_TEST_URI: replica.uri },
  });
  const [code] = await once(suite, "exit");
  process.exitCode = code ?? 1;
} finally {
  await replica.close();
}
