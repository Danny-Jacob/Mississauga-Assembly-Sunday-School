import test from "node:test";
import assert from "node:assert/strict";
import { buffer } from "node:stream/consumers";
import { randomBytes } from "node:crypto";
import { testDatabase } from "./database.js";
import { connectMongo } from "../src/repositories/mongo.js";
import { seedData } from "../src/repositories/seed.js";
import { supplement } from "../src/repositories/supplement.js";

test("GridFS uploads atomically commit metadata and chunks, including multi-chunk ranges", async () => {
  const database = testDatabase(process.env.MONGODB_TEST_URI);
  const mongo = await connectMongo(database.config);
  try {
    const meta = {
      id: "upload",
      key: "first.webm",
      ownerId: "teacher",
      type: "video",
      mime: "video/webm",
    };
    const bytes = randomBytes(700000);
    await mongo.storage.save(meta, bytes);
    const files = mongo.db.collection("assets.files");
    const chunks = mongo.db.collection("assets.chunks");
    assert.equal((await files.findOne({ _id: meta.key })).length, bytes.length);
    assert.equal(await chunks.countDocuments({ files_id: meta.key }), 3);
    const range = { start: 260000, end: 300123 };
    assert.deepEqual(
      await buffer(mongo.storage.open(meta.key, range)),
      bytes.subarray(range.start, range.end + 1),
    );

    // The unique metadata ID conflicts after the file and chunk writes.
    const failed = { ...meta, key: "second.webm" };
    await assert.rejects(
      mongo.storage.save(failed, bytes),
      (error) => error.code === 11000,
    );
    assert.equal(await files.countDocuments({ _id: failed.key }), 0);
    assert.equal(await chunks.countDocuments({ files_id: failed.key }), 0);
    assert.equal((await mongo.repositories.media.get(meta.id)).key, meta.key);
    assert.deepEqual(await buffer(mongo.storage.open(meta.key)), bytes);
  } finally {
    await mongo.close();
    await database.dispose();
  }
});

test("supplementing saved inboxes retains submitted and previously edited sample rows", () => {
  const catalog = seedData(true);
  catalog.prayers = [{ id: "from-backup", message: "Saved before migration." }];
  catalog.questions = [
    { id: "sample-question-parable", answer: "An editor’s saved answer." },
  ];
  const populated = supplement(catalog);
  assert.equal(populated.prayers.length, 4);
  assert.equal(populated.prayers[0].message, "Saved before migration.");
  assert.equal(populated.questions.length, 3);
  assert.equal(populated.questions[0].answer, "An editor’s saved answer.");
});
