import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { ok } from "../lib/errors.js";
import {
  querySchema,
  attempts,
  prayerSchema,
  questionSchema,
  identifier,
} from "../validators/content.js";
import { grade } from "../services/challenges.js";
export const limiter = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_q, res) =>
      res
        .status(429)
        .json({
          error: {
            message: "Too many requests. Please wait and try again.",
            fields: {},
          },
        }),
  });
export function publicRoutes(content, intake) {
  const r = Router(),
    submitLimit = limiter(15 * 60_000, 12),
    playLimit = limiter(60_000, 45);
  r.get("/page-copy", async (_req, res) => ok(res, (await content.settings()).pageCopy || {}));
  r.get("/home", async (_q, res) => ok(res, await content.home()));
  r.get("/about", async (_q, res) => ok(res, await content.about()));
  for (const k of ["lessons", "challenges", "events", "teachers", "faqs"]) {
    r.get("/" + k, async (req, res) =>
      ok(res, await content.publicList(k, querySchema.parse(req.query))),
    );
    r.get("/" + k + "/:id", async (req, res) =>
      ok(res, await content.detail(k, identifier.parse(req.params.id))),
    );
  }
  r.post("/challenges/:id/attempt", playLimit, async (req, res) => {
    const c = await content.requirePublished(
      "challenges",
      identifier.parse(req.params.id),
    );
    ok(res, grade(c, attempts.parse(req.body).answers));
  });
  r.get("/questions", async (req, res) =>
    ok(res, await intake.publicQuestions(querySchema.parse(req.query))),
  );
  r.post("/questions", submitLimit, async (req, res) =>
    ok(res, await intake.question(questionSchema.parse(req.body)), 201),
  );
  r.post("/prayers", submitLimit, async (req, res) =>
    ok(res, await intake.prayer(prayerSchema.parse(req.body)), 201),
  );
  return r;
}
