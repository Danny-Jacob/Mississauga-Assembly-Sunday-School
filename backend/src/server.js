import { createApp } from "./app.js";
import { readConfig } from "./config/env.js";
const config = readConfig();
const { app, close } = await createApp(config);
const server = app.listen(config.port, config.host, () =>
  console.info(
    "Sunday School API listening on " +
      config.host +
      ":" +
      config.port +
      " (temporary storage)",
  ),
);
for (const event of ["SIGINT", "SIGTERM"])
  process.once(event, () => {
    server.close(async () => {
      await close();
      process.exit(0);
    });
    server.closeIdleConnections();
  });
