import test from "node:test";
import assert from "node:assert/strict";
import { fixture, headers, contentPath, editable } from "./fixture.js";
import { seedDatabase } from "../src/repositories/bootstrap.js";
import { connectMongo } from "../src/repositories/mongo.js";

test("repeated migrations preserve edited accounts and deleted sample content", async (t) => {
  const f = await fixture(t);
  const admin = await f.sign("ADMIN");
  const path = contentPath("teachers", "jo-alden");
  await admin.delete(path).set(headers).send({ revision: 1 }).expect(200);
  const teacher = await f.repositories.accounts.get("initial-teacher");
  const updated = await f.repositories.accounts.replace(
    teacher.id,
    { ...teacher, active: false },
    teacher.revision,
  );
  await seedDatabase(f.repositories, f.cfg);
  assert.equal(await f.repositories.teachers.get("jo-alden"), null);
  assert.deepEqual(await f.repositories.accounts.get(teacher.id), updated);
  assert.equal((await f.repositories.media.list()).length, 2);
});

test("withdrawing and deleting featured records keeps site settings editable", async (t) => {
  const f = await fixture(t);
  const admin = await f.sign("ADMIN");
  const settings = await f.repositories.settings.get("site");
  const lesson = await f.repositories.lessons.get(settings.featuredLesson);
  await admin
    .put(contentPath("lessons", lesson.id))
    .set(headers)
    .send({
      record: { ...editable("lessons", lesson), status: "draft" },
      revision: lesson.revision,
    })
    .expect(200);
  const event = await f.repositories.events.get(settings.featuredEvent);
  await admin
    .delete(contentPath("events", event.id))
    .set(headers)
    .send({ revision: event.revision })
    .expect(200);
  const home = (await f.api.get("/api/public/home").expect(200)).body.data;
  assert.equal(home.settings.featuredLesson, "");
  assert.equal(home.settings.featuredEvent, "");
  const { id, updatedAt, revision, ...record } = (
    await admin.get("/api/staff/settings")
  ).body.data;
  await admin
    .put("/api/staff/settings")
    .set(headers)
    .send({ revision, record })
    .expect(200);
});

test("database failure closes startup and readiness reports outages", async (t) => {
  const f = await fixture(t, { sample: false });
  await f.close();
  await f.api.get("/api/health").expect(503);
  await assert.rejects(
    connectMongo({
      mongoUri: "mongodb://127.0.0.1:1",
      testDatabase: f.cfg.testDatabase,
    }),
    /MongoDB startup failed/,
  );
});
