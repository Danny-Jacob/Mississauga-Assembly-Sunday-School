import { test } from "node:test";
import assert from "node:assert/strict";
import { fixture, headers, editable, contentPath } from "./fixture.js";
for (const type of [
  "blanks",
  "choice",
  "sequence",
  "match",
  "boolean",
  "words",
])
  test(
    "anonymous " +
      type +
      " challenge grades attempts on the server and allows retry",
    async (t) => {
      const f = await fixture(t);
      const c = (await f.repositories.challenges.list()).find(
          (c) => c.type === type,
        ),
        url = "/api/public/challenges/" + c.id;
      const visible = (await f.api.get(url).expect(200)).body.data;
      assert.ok(visible.questions.length);
      assert.doesNotMatch(
        JSON.stringify(visible),
        /"answers"|"successMessage"|"ownerId"/,
      );
      assert.doesNotMatch(
        JSON.stringify((await f.api.get("/api/public/challenges")).body),
        /"answers"/,
      );
      const wrong = await f.api
        .post(url + "/attempt")
        .set(headers)
        .send({ answers: {} })
        .expect(200);
      assert.equal(wrong.body.data.correct, false);
      assert.deepEqual(
        wrong.body.data.incorrect,
        c.questions.map((q) => q.id),
      );
      const answers = Object.fromEntries(
        c.questions.map((q) => [
          q.id,
          type === "choice"
            ? [...q.answers].reverse()
            : type === "blanks"
              ? q.answers.map((s) => " " + s.toUpperCase() + "! ")
              : q.answers,
        ]),
      );
      const right = await f.api
        .post(url + "/attempt")
        .set(headers)
        .send({ answers })
        .expect(200);
      assert.equal(right.body.data.correct, true);
      assert.equal(right.body.data.message, c.successMessage);
      assert.equal((await f.repositories.sessions.list()).length, 0);
    },
  );
test("challenge preview, revision workflow and invalid matching pairs", async (t) => {
  const f = await fixture(t),
    teacher = await f.sign("TEACHER"),
    admin = await f.sign("ADMIN");
  const record = editable(
    "challenges",
    await f.repositories.challenges.get("soil-pairs"),
  );
  record.status = "draft";
  const preview = (
    await teacher
      .post("/api/staff/challenge-preview")
      .set(headers)
      .send({ record })
      .expect(200)
  ).body.data;
  assert.equal(preview.questions[0].answers, undefined);
  const answers = Object.fromEntries(
    record.questions.map((q) => [q.id, q.answers]),
  );
  await teacher
    .post("/api/staff/challenge-preview/check")
    .set(headers)
    .send({ record, answers })
    .expect(200);
  const row = (
    await teacher
      .post(contentPath("challenges"))
      .set(headers)
      .send({ record })
      .expect(201)
  ).body.data;
  await f.api
    .post("/api/public/challenges/" + row.id + "/attempt")
    .set(headers)
    .send({ answers })
    .expect(404);
  const invalid = {
    ...record,
    status: "published",
    questions: [{ ...record.questions[0], left: ["Unmatched"] }],
  };
  await admin
    .put(contentPath("challenges", row.id))
    .set(headers)
    .send({ record: invalid, revision: row.revision })
    .expect(422);
  await admin
    .put(contentPath("challenges", row.id))
    .set(headers)
    .send({
      record: { ...record, status: "published" },
      revision: row.revision,
    })
    .expect(200);
  await f.api.get("/api/public/challenges/" + row.id).expect(200);
});
