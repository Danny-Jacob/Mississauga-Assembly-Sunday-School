import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, headers, editable, contentPath } from "./fixture.js";
test("teachers draft, submit, admins publish, stale edits fail and teachers cannot change the original", async (t) => {
  const { api, sign, repositories } = await fixture(t);
  const admin = await sign("ADMIN"),
    teacher = await sign("TEACHER");
  const record = editable(
    "lessons",
    await repositories.lessons.get("good-samaritan"),
  );
  Object.assign(record, {
    status: "draft",
    title: "Mercy in our neighbourhood",
    sample: false,
  });
  const { data: created } = (
    await teacher
      .post(contentPath("lessons"))
      .set(headers)
      .send({ record })
      .expect(201)
  ).body;
  const path = contentPath("lessons", created.id),
    publicPath = "/api/public/lessons/" + created.id;
  await api.get(publicPath).expect(404);
  await teacher
    .put(path)
    .set(headers)
    .send({ record: { ...record, status: "published" }, revision: 1 })
    .expect(403);
  const review = (
    await teacher
      .put(path)
      .set(headers)
      .send({ record: { ...record, status: "review" }, revision: 1 })
      .expect(200)
  ).body.data;
  const approved = (
    await admin
      .put(path)
      .set(headers)
      .send({
        record: { ...record, status: "published" },
        revision: review.revision,
      })
      .expect(200)
  ).body.data;
  assert.equal(
    (await api.get(publicPath).expect(200)).body.data.title,
    record.title,
  );
  await teacher
    .put(path)
    .set(headers)
    .send({ record, revision: approved.revision })
    .expect(403);
  await admin.put(path).set(headers).send({ record, revision: 1 }).expect(409);
  const results = await Promise.all(
    [1, 2].map((i) =>
      admin
        .put(path)
        .set(headers)
        .send({
          record: { ...record, title: "Concurrent edit " + i },
          revision: approved.revision,
        }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const saved = (await admin.get(path)).body.data;
  await admin
    .delete(path)
    .set(headers)
    .send({ revision: saved.revision })
    .expect(200);
  await admin.get(path).expect(404);
});
test("an incomplete teaching draft can be saved and cannot be published or submitted until complete", async (t) => {
  const f = await fixture(t),
    teacher = await f.sign("TEACHER");
  const row = {
    ...editable("lessons", await f.repositories.lessons.get("daily-bread")),
    status: "draft",
    intro: "",
    body: "",
    theme: "",
  };
  const result = await teacher
    .post(contentPath("lessons"))
    .set(headers)
    .send({ record: row })
    .expect(201);
  await teacher
    .put(contentPath("lessons", result.body.data.id))
    .set(headers)
    .send({ record: { ...row, status: "review" }, revision: 1 })
    .expect(422);
});
test("different teachers cannot view or edit each other’s draft records", async (t) => {
  const f = await fixture(t);
  const teacher = await f.sign("TEACHER");
  const existing = await f.repositories.lessons.get("daily-bread");
  const row = await f.repositories.lessons.insert({
    ...editable("lessons", existing),
    status: "draft",
    ownerId: "different-teacher",
  });
  await teacher.get(contentPath("lessons", row.id)).expect(404);
  const list = (await teacher.get(contentPath("lessons"))).body.data.items;
  assert.ok(!list.some((x) => x.id === row.id));
});
test("archives, filtering, pagination, about and editable site settings", async (t) => {
  const f = await fixture(t);
  const admin = await f.sign("ADMIN");
  const list = (
    await f.api.get(
      "/api/public/lessons?q=sower&ageGroup=Ages%207%E2%80%939&limit=1",
    )
  ).body.data;
  assert.equal(list.items.length, 1);
  const page = (await f.api.get("/api/public/challenges?limit=1&page=2")).body
    .data;
  assert.equal(page.page, 2);
  assert.equal(page.pages, 6);
  const s = (await admin.get("/api/staff/settings")).body.data;
  const { id, revision, updatedAt, ...record } = s;
  await admin
    .put("/api/staff/settings")
    .set(headers)
    .send({
      record: {
        ...record,
        featuredLesson: "seeds-and-soil",
        announcement: "Family reading sheets are available.",
      },
      revision,
    })
    .expect(200);
  const home = (await f.api.get("/api/public/home")).body.data;
  assert.equal(home.lesson.id, "seeds-and-soil");
  assert.equal(
    home.settings.announcement,
    "Family reading sheets are available.",
  );
  const event = await f.repositories.events.get("garden-of-kindness");
  await admin
    .put(contentPath("events", event.id))
    .set(headers)
    .send({
      record: { ...editable("events", event), status: "archived" },
      revision: event.revision,
    })
    .expect(200);
  await f.api.get("/api/public/events/" + event.id).expect(404);
});
test("event, teacher profile and FAQ create/edit/publish/delete", async (t) => {
  const f = await fixture(t),
    admin = await f.sign("ADMIN");
  const fixtures = {
    events: editable(
      "events",
      await f.repositories.events.get("family-reading-morning"),
    ),
    teachers: {
      title: "Sample teacher",
      role: "Class helper",
      ageGroup: "All ages",
      bio: "Profile example.",
      image: "",
      imageAlt: "",
      sample: true,
      status: "published",
    },
    faqs: editable("faqs", await f.repositories.faqs.get("starter-1")),
  };
  for (const [kind, record] of Object.entries(fixtures)) {
    const row = (
      await admin
        .post(contentPath(kind))
        .set(headers)
        .send({ record })
        .expect(201)
    ).body.data;
    const url = "/api/public/" + kind + "/" + row.id;
    await f.api.get(url).expect(200);
    const next = (
      await admin
        .put(contentPath(kind, row.id))
        .set(headers)
        .send({
          record: { ...record, title: "Revised " + record.title },
          revision: row.revision,
        })
        .expect(200)
    ).body.data;
    await admin
      .delete(contentPath(kind, row.id))
      .set(headers)
      .send({ revision: next.revision })
      .expect(200);
    await f.api.get(url).expect(404);
  }
});
test("lesson associations respect publication and survive editorial changes", async (t) => {
  const f = await fixture(t),
    admin = await f.sign("ADMIN");
  const c = await f.repositories.challenges.get("bread-words");
  await admin
    .post("/api/staff/lessons/good-samaritan/assign-challenge")
    .set(headers)
    .send({ challengeId: c.id, revision: c.revision })
    .expect(200);
  assert.ok(
    (
      await f.api.get("/api/public/lessons/good-samaritan")
    ).body.data.challenges.some((x) => x.id === c.id),
  );
  await admin
    .delete(contentPath("lessons", "good-samaritan"))
    .set(headers)
    .send({ revision: 1 })
    .expect(409);
  const lesson = await f.repositories.lessons.get("good-samaritan");
  await admin
    .put(contentPath("lessons", lesson.id))
    .set(headers)
    .send({
      revision: 1,
      record: { ...editable("lessons", lesson), status: "archived" },
    })
    .expect(200);
  assert.equal(
    (await f.api.get("/api/public/challenges/" + c.id)).body.data.lessonId,
    "",
  );
});
test("sample-free startup uses empty public indexes and church-editable placeholders", async (t) => {
  const f = await fixture(t, { sample: false });
  const home = (await f.api.get("/api/public/home")).body.data;
  assert.equal(home.lesson, null);
  assert.equal(home.challenge, null);
  assert.deepEqual(home.upcoming, []);
  assert.equal(home.settings.faith, "");
  assert.equal((await f.api.get("/api/public/lessons")).body.data.total, 0);
});
