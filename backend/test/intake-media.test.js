import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { fixture, headers, editable, contentPath } from "./fixture.js";
test("anonymous prayers discard identifying inputs, deduplicate retries and stay private throughout review", async (t) => {
  const f = await fixture(t, { sample: false }),
    admin = await f.sign("ADMIN");
  const body = {
    submissionId: randomUUID(),
    anonymous: true,
    email: "unused@example.invalid",
    name: "Discard this",
    message: "Please pray for a family journey.",
  };
  for (let i = 0; i < 2; i++) {
    const r = await f.api
      .post("/api/public/prayers")
      .set(headers)
      .send(body)
      .expect(201);
    assert.deepEqual(r.body.data, { received: true });
  }
  await f.api.get("/api/public/prayers").expect(404);
  const list = (await admin.get("/api/staff/prayers")).body.data;
  assert.equal(list.total, 1);
  const r = list.items[0];
  assert.equal(r.email, "");
  assert.equal(r.name, "");
  assert.ok(r.submittedAt);
  await admin
    .patch("/api/staff/prayers/" + r.id)
    .set(headers)
    .send({ status: "handled", revision: r.revision })
    .expect(200);
  const home = (await f.api.get("/api/public/home")).text;
  assert.ok(!home.includes(body.message));
  await admin
    .delete("/api/staff/prayers/" + r.id)
    .set(headers)
    .send({ revision: r.revision + 1 })
    .expect(200);
});
test("named prayer input validation and honeypot", async (t) => {
  const f = await fixture(t, { sample: false });
  await f.api
    .post("/api/public/prayers")
    .set(headers)
    .send({ email: "bad", message: "A prayer request." })
    .expect(422);
  await f.api
    .post("/api/public/prayers")
    .set(headers)
    .send({ website: "filled", message: "A prayer request." })
    .expect(422);
  assert.equal((await f.repositories.prayers.list()).length, 0);
});
test("question approval exposes only edited wording, approved answer and category; rejection removes it", async (t) => {
  const f = await fixture(t, { sample: false });
  const admin = await f.sign("ADMIN");
  const v = {
    name: "Private submitter",
    category: "Christian Living",
    message: "Who is my neighbour this week?",
  };
  await f.api.post("/api/public/questions").set(headers).send(v).expect(201);
  assert.ok(
    !(await f.api.get("/api/public/questions")).text.includes(v.message),
  );
  const r = (await admin.get("/api/staff/questions")).body.data.items[0];
  const body = {
    message: "How can I show mercy?",
    answer: "Read Luke 10:25–37 together.",
    category: v.category,
    status: "approved",
    revision: r.revision,
  };
  await admin
    .patch("/api/staff/questions/" + r.id)
    .set(headers)
    .send({ ...body, answer: "" })
    .expect(422);
  await admin
    .patch("/api/staff/questions/" + r.id)
    .set(headers)
    .send(body)
    .expect(200);
  const published = await f.api.get(
    "/api/public/questions?category=Christian%20Living",
  );
  assert.ok(published.text.includes(body.message));
  assert.ok(!published.text.includes(v.name));
  assert.ok(!published.text.includes(v.message));
  await admin
    .patch("/api/staff/questions/" + r.id)
    .set(headers)
    .send({ ...body, status: "rejected", revision: 2 })
    .expect(200);
  assert.ok(
    !(await f.api.get("/api/public/questions")).text.includes(body.message),
  );
});
test("media is typed, compressed and stays private until its record is published", async (t) => {
  const f = await fixture(t),
    teacher = await f.sign("TEACHER"),
    admin = await f.sign("ADMIN");
  const png = await sharp({
    create: { width: 40, height: 30, channels: 3, background: "#38704b" },
  })
    .png()
    .toBuffer();
  const upload = (agent, purpose, bytes, name, type) =>
    agent
      .post("/api/staff/uploads/" + purpose)
      .set(headers)
      .attach("file", bytes, { filename: name, contentType: type });
  await upload(teacher, "event-image", png, "garden.png", "image/png").expect(
    403,
  );
  await upload(
    teacher,
    "lesson-image",
    Buffer.from("plain notes"),
    "notes.txt",
    "text/plain",
  ).expect(415);
  const url = (
    await upload(
      teacher,
      "lesson-image",
      png,
      "garden.png",
      "image/png",
    ).expect(201)
  ).body.data.url;
  await f.api.get(url).expect(404);
  await teacher
    .get(url)
    .expect("Content-Type", /image\/webp/)
    .expect(200);
  const row = await f.repositories.lessons.get("daily-bread");
  await admin
    .put(contentPath("lessons", row.id))
    .set(headers)
    .send({
      record: {
        ...editable("lessons", row),
        image: url,
        imageAlt: "A green square",
      },
      revision: row.revision,
    })
    .expect(200);
  await f.api.get(url).expect(200);
  await f.api.get(url).set("Range", "bytes=0-5").expect(206);
  await f.api.get(url).set("Range", "bytes=9999999-").expect(416);
  const pdf = await upload(
    admin,
    "lesson-resource",
    Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF"),
    "sheet.pdf",
    "application/pdf",
  ).expect(201);
  const resource = await admin.get(pdf.body.data.url).expect(200);
  assert.match(resource.headers["content-disposition"], /attachment/);
});
test("private submissions survive a new backend instance on the same database", async (t) => {
  const one = await fixture(t, { sample: false });
  await one.api
    .post("/api/public/prayers")
    .set(headers)
    .send({ message: "Please remember our study group." })
    .expect(201);
  await one.close();
  const { createApp } = await import("../src/app.js");
  const two = await createApp(one.cfg);
  try {
    const rows = await two.repositories.prayers.list();
    assert.equal(rows.length, 1);
    assert.equal(rows[0].message, "Please remember our study group.");
  } finally {
    await two.close();
  }
});
test("separate submissions with the same wording get independent receipts, including clients without a retry ID", async (t) => {
  const f = await fixture(t, { sample: false }),
    body = { category: "General Questions", message: "What is a parable?" };
  const id = randomUUID();
  const send = (values) =>
    f.api.post("/api/public/questions").set(headers).send(values);
  await Promise.all([
    send({ ...body, submissionId: id }).expect(201),
    send({ ...body, submissionId: id }).expect(201),
  ]);
  await send({ ...body, submissionId: randomUUID() }).expect(201);
  await send(body).expect(201);
  await send(body).expect(201);
  await send({
    ...body,
    submissionId: id,
    message: "Another question for class?",
  }).expect(409);
  assert.equal((await f.repositories.questions.list()).length, 4);
});
