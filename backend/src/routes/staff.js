import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import { adminOnly } from "../services/auth.js";
import { checkKind } from "../services/content.js";
import { allowPurpose } from "../services/media.js";
import { grade } from "../services/challenges.js";
import { project, filterRows, pageOf } from "../services/projections.js";
import { ok, fail } from "../lib/errors.js";
import {
  contentSchemas,
  parseContent,
  querySchema,
  writeBody,
  deleteBody,
  revision,
  prayerUpdate,
  moderation,
  account,
  attempts,
  identifier,
} from "../validators/content.js";
import { limiter } from "./public.js";
export function staffRoutes(content, intake, auth, media) {
  const r = Router();
  r.use(auth.protect);
  r.get("/overview", async (req, res) =>
    ok(res, await content.overview(req.staff)),
  );
  r.param("kind", (req, _res, next, kind) => {
    checkKind(kind, req.staff);
    next();
  });
  r.param("id", (_req, _res, next, id) => {
    identifier.parse(id);
    next();
  });
  r.get("/content/:kind", async (req, res) =>
    ok(
      res,
      await content.staffList(
        req.params.kind,
        querySchema.parse(req.query),
        req.staff,
      ),
    ),
  );
  r.get("/content/:kind/:id", async (req, res) =>
    ok(res, await content.staffRead(req.params.kind, req.params.id, req.staff)),
  );
  async function save(req, res) {
    const { kind, id } = req.params;
    const body = writeBody.parse(req.body);
    if (id) revision.parse(body.revision);
    const values = parseContent(kind, body.record);
    ok(
      res,
      await content.save(kind, id, values, body.revision, req.staff),
      id ? 200 : 201,
    );
  }
  r.post("/content/:kind", save);
  r.put("/content/:kind/:id", save);
  r.delete("/content/:kind/:id", async (req, res) => {
    await content.remove(
      req.params.kind,
      req.params.id,
      deleteBody.parse(req.body).revision,
      req.staff,
    );
    ok(res, { deleted: true });
  });
  r.post("/challenge-preview", async (req, res) => {
    const { record } = writeBody.parse(req.body);
    const c = contentSchemas.challenges.parse(record);
    ok(res, project("challenges", { id: "preview", ...c }, true));
  });
  r.post("/challenge-preview/check", async (req, res) => {
    const schema = z.strictObject({
      record: contentSchemas.challenges,
      answers: attempts.shape.answers,
    });
    const { record, answers } = schema.parse(req.body);
    ok(res, grade(record, answers));
  });
  const single = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 30 * 1024 * 1024, files: 1, fields: 0, parts: 2 },
  }).single("file");
  r.post(
    "/uploads/:purpose",
    limiter(60000, 15),
    (req, _res, next) => {
      allowPurpose(req.params.purpose, req.staff);
      next();
    },
    single,
    async (req, res) =>
      ok(res, await media.save(req.params.purpose, req.staff, req.file), 201),
  );
  r.use(adminOnly);
  r.get("/options/:kind", async (req, res) =>
    ok(
      res,
      await content.options(
        req.params.kind,
        req.staff,
        querySchema.parse(req.query).status,
      ),
    ),
  );
  r.post("/lessons/:id/assign-challenge", async (req, res) => {
    const v = z
      .strictObject({ challengeId: identifier, revision })
      .parse(req.body);
    ok(
      res,
      await content.assignChallenge(req.params.id, v.challengeId, v.revision),
    );
  });
  for (const k of ["prayers", "questions"]) {
    r.get("/" + k, async (req, res) =>
      ok(res, await intake.list(k, querySchema.parse(req.query))),
    );
    r.patch("/" + k + "/:id", async (req, res) =>
      ok(
        res,
        await intake.update(
          k,
          req.params.id,
          (k === "prayers" ? prayerUpdate : moderation).parse(req.body),
        ),
      ),
    );
    r.delete("/" + k + "/:id", async (req, res) => {
      await intake.remove(
        k,
        req.params.id,
        deleteBody.parse(req.body).revision,
      );
      ok(res, { deleted: true });
    });
  }
  r.get("/settings", async (_req, res) => ok(res, await content.settings()));
  r.put("/settings", async (req, res) => {
    const v = writeBody.parse(req.body);
    ok(res, await content.saveSettings(v.record, revision.parse(v.revision)));
  });
  r.get("/accounts", async (req, res) => {
    const query = querySchema.parse(req.query);
    ok(res, pageOf(filterRows(await auth.accounts(), query), query));
  });
  async function saveAccount(req, res) {
    const v = writeBody.parse(req.body);
    if (req.params.id) revision.parse(v.revision);
    ok(
      res,
      await auth.save(
        req.staff,
        req.params.id,
        account.parse(v.record),
        v.revision,
      ),
      req.params.id ? 200 : 201,
    );
  }
  r.post("/accounts", saveAccount);
  r.put("/accounts/:id", saveAccount);
  r.delete("/accounts/:id", async (req, res) => {
    await auth.remove(
      req.staff,
      req.params.id,
      deleteBody.parse(req.body).revision,
    );
    ok(res, { deleted: true });
  });
  r.use(() => fail(404, "Staff endpoint not found."));
  return r;
}
