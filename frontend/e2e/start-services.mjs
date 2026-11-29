import { once } from "node:events";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { createApp } from "../../backend/src/app.js";
import { readConfig } from "../../backend/src/config/env.js";

async function startServices() {
  const host = "127.0.0.1";
  const config = readConfig({
    NODE_ENV: "test",
    PORT: "4182",
    HOST: host,
    FRONTEND_ORIGINS: "http://127.0.0.1:5182",
    ADMIN_USERNAME: process.env.E2E_ADMIN_USER,
    ADMIN_PASSWORD: process.env.E2E_ADMIN_PASS,
    TEACHER_USERNAME: process.env.E2E_TEACHER_USER,
    TEACHER_PASSWORD: process.env.E2E_TEACHER_PASS,
    SEED_SAMPLES: "true",
    UPLOAD_DIR: path.join(tmpdir(), "assembly-browser-test-uploads"),
  });
  const api = await createApp({ ...config, logging: false });
  const server = api.app.listen(config.port, host);
  let frontend;
  async function stop() {
    await frontend?.close();
    if (server.listening) {
      const closed = new Promise((resolve) => server.close(resolve));
      server.closeAllConnections();
      await closed;
    }
    await api.close();
  }
  try {
    await once(server, "listening");
    frontend = await createServer({
      root: fileURLToPath(new URL("../", import.meta.url)),
      cacheDir: "node_modules/.vite-e2e",
      logLevel: "error",
      define: { "import.meta.env.VITE_API_URL": JSON.stringify("/api") },
      server: {
        host,
        port: 5182,
        strictPort: true,
        proxy: { "/api": "http://127.0.0.1:4182" },
      },
    });
    await frontend.listen();
    return stop;
  } catch (error) {
    await stop();
    throw error;
  }
}

const stop = await startServices();
process.once("disconnect", async () => {
  await stop();
  process.exit(0);
});
process.send({ ready: true });
