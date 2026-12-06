import express from "express";
import helmet from "helmet";
import cors from "cors";
import { readConfig } from "./config/env.js";
import { connectMongo } from "./repositories/mongo.js";
import { seedDatabase } from "./repositories/bootstrap.js";
import { createAuth } from "./services/auth.js";
import { mediaService } from "./services/media.js";
import { contentService } from "./services/content.js";
import { intakeService } from "./services/intake.js";
import { errorHandler, fail, ok } from "./lib/errors.js";
import { login, identifier } from "./validators/content.js";
import { publicRoutes, limiter } from "./routes/public.js";
import { staffRoutes } from "./routes/staff.js";
export async function createApp(config = readConfig()) {
  const mongo = await connectMongo(config);
  const { repositories: repos, storage } = mongo;
  let auth;
  try {
    await seedDatabase(repos, config);
    auth = await createAuth(repos, config);
  } catch (error) {
    await mongo.close();
    throw error;
  }
  const media = mediaService(repos, storage),
    content = contentService(repos, media),
    intake = intakeService(repos);
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", config.proxy || false);
  app.use(
    helmet({ strictTransportSecurity: config.production ? undefined : false }),
  );
  app.use((req, res, next) => {
    res.set("Cache-Control", "private, no-store");
    const start = Date.now();
    if (config.logging !== false)
      res.on("finish", () =>
        console.info(
          JSON.stringify({
            method: req.method,
            status: res.statusCode,
            ms: Date.now() - start,
          }),
        ),
      );
    next();
  });
  app.use((req, _res, next) => {
    const origin = req.get("Origin");
    if (origin && !config.origins.includes(origin))
      fail(403, "This origin is not permitted.");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("X-Sunday-School") !== "web"
    )
      fail(403, "Missing request verification header.");
    next();
  });
  app.use(
    cors({
      origin: config.origins,
      credentials: true,
      methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "X-Sunday-School"],
      maxAge: 600,
    }),
  );
  app.use("/api", limiter(60000, 350), express.json({ limit: "256kb" }));
  app.get("/api/health", async (_req, res) => {
    try {
      await mongo.ping();
    } catch {
      fail(503, "Database unavailable.");
    }
    ok(res, { status: "ok", storage: "mongodb" });
  });
  app.post("/api/auth/login", limiter(15 * 60_000, 20), async (req, res) =>
    ok(res, await auth.login(req, res, login.parse(req.body))),
  );
  app.get("/api/auth/session", auth.protect, (req, res) => ok(res, req.staff));
  app.get("/api/auth/status", async (req, res) =>
    ok(res, await auth.current(req)),
  );
  app.post("/api/auth/logout", async (req, res) => {
    await auth.logout(req, res);
    ok(res, { signedOut: true });
  });
  app.get("/api/media/:id", async (req, res) => {
    identifier.parse(req.params.id);
    await media.serve(req, res, await auth.current(req));
  });
  app.use("/api/public", publicRoutes(content, intake));
  app.use("/api/staff", staffRoutes(content, intake, auth, media));
  app.use(() => fail(404, "This endpoint does not exist."));
  app.use(errorHandler);
  return { app, close: mongo.close, repositories: repos };
}
