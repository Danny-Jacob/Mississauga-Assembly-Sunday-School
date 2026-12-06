import { MongoClient, GridFSBucket } from "mongodb";
import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";
import { fail } from "../lib/errors.js";

const editorial = {
  title: { bsonType: "string" },
  status: { enum: ["draft", "review", "published", "archived"] },
  ownerId: { bsonType: "string" },
};
const string = { bsonType: "string" };
const models = {
  lessons: {
    ...editorial,
    date: string,
    ageGroup: string,
    resources: { bsonType: "array" },
  },
  challenges: {
    ...editorial,
    lessonId: string,
    questions: { bsonType: "array" },
  },
  events: {
    ...editorial,
    stage: { enum: ["upcoming", "completed"] },
    date: string,
  },
  teachers: { ...editorial, role: string, bio: string },
  faqs: { ...editorial, category: string, answer: string },
  settings: {
    schoolName: string,
    featuredLesson: string,
    featuredChallenge: string,
    featuredEvent: string,
  },
  prayers: {
    status: { enum: ["pending", "reviewed", "handled"] },
    message: string,
    anonymous: { bsonType: "bool" },
    submittedAt: string,
  },
  questions: {
    status: { enum: ["pending", "approved", "rejected"] },
    message: string,
    category: string,
    answer: string,
    submittedAt: string,
  },
  accounts: {
    username: string,
    usernameKey: string,
    passwordHash: string,
    active: { bsonType: "bool" },
    role: { enum: ["ADMIN", "TEACHER"] },
  },
  sessions: {
    accountId: string,
    accountRevision: { bsonType: "number" },
    expires: { bsonType: "number" },
    expiresAt: { bsonType: "date" },
  },
  media: {
    key: string,
    ownerId: string,
    type: { enum: ["resource", "video", "image"] },
    mime: string,
    size: { bsonType: "number" },
  },
};
const indexes = {
  lessons: [
    { key: { status: 1, date: -1 } },
    { key: { ownerId: 1, status: 1 } },
  ],
  challenges: [
    { key: { lessonId: 1, status: 1 } },
    { key: { ownerId: 1, status: 1 } },
  ],
  events: [{ key: { status: 1, stage: 1, date: 1 } }],
  teachers: [{ key: { status: 1 } }],
  faqs: [{ key: { status: 1, category: 1 } }],
  prayers: [{ key: { status: 1, submittedAt: -1 } }],
  questions: [{ key: { status: 1, category: 1, submittedAt: -1 } }],
  accounts: [{ key: { usernameKey: 1 }, unique: true }],
  sessions: [
    { key: { expiresAt: 1 }, expireAfterSeconds: 0 },
    { key: { accountId: 1 } },
  ],
  media: [{ key: { key: 1 }, unique: true }],
};
async function provision(db) {
  for (const [name, fields] of Object.entries(models)) {
    const properties = {
      _id: string,
      revision: { bsonType: "number", minimum: 1 },
      updatedAt: string,
      ...fields,
    };
    const validator = {
      $jsonSchema: {
        bsonType: "object",
        required: Object.keys(properties),
        properties,
      },
    };
    try {
      await db.createCollection(name, { validator });
    } catch (err) {
      if (err.code !== 48) throw err;
    }
    if (indexes[name]) await db.collection(name).createIndexes(indexes[name]);
  }
  await db
    .collection("assets.files")
    .createIndex({ filename: 1, uploadDate: 1 });
  await db
    .collection("assets.chunks")
    .createIndex({ files_id: 1, n: 1 }, { unique: true });
  await db
    .collection("receipts")
    .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  for (const group of ["editorial", "accounts", "bootstrap"]) {
    await db
      .collection("writeGuards")
      .updateOne(
        { _id: group },
        { $setOnInsert: { generation: 0 } },
        { upsert: true },
      );
  }
}
function decode(doc) {
  if (!doc) return null;
  const { _id, usernameKey, expiresAt, ...row } = doc;
  return { ...row, id: _id };
}
function encode(kind, id, values, revision) {
  const { id: discarded, ...rest } = values;
  const doc = {
    ...rest,
    _id: id,
    revision,
    updatedAt: new Date().toISOString(),
  };
  if (kind === "accounts") doc.usernameKey = doc.username.toLowerCase();
  if (kind === "sessions") doc.expiresAt = new Date(doc.expires);
  return doc;
}
export const applicationDatabase = "mississauga_sunday_school";
export async function connectMongo(config) {
  let client;
  try {
    if (!config.mongoUri) throw Error("missing");
    client = new MongoClient(config.mongoUri, {
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 8000,
      maxPoolSize: 20,
      appName: "SundaySchool",
    });
    await client.connect();
    const name = config.testDatabase ?? applicationDatabase;
    if (config.testDatabase !== undefined && !/^ss_qa_[a-f0-9]{24}$/.test(name))
      throw Error("Invalid isolated test database");
    const db = client.db(name);
    await db.command({ ping: 1 });
    await provision(db);
    const context = new AsyncLocalStorage();
    const options = () => ({ session: context.getStore() });
    const repositories = {};
    for (const kind of Object.keys(models)) {
      const collection = db.collection(kind);
      const get = async (id) =>
        decode(await collection.findOne({ _id: id }, options()));
      async function conflict(id) {
        if (!(await get(id))) fail(404, "Record not found.");
        fail(409, "This record changed. Reload it before continuing.");
      }
      repositories[kind] = {
        get,
        list: async (filter = {}) =>
          (await collection.find(filter, options()).toArray()).map(decode),
        async insert(values) {
          const doc = encode(kind, values.id || randomUUID(), values, 1);
          await collection.insertOne(doc, options());
          return decode(doc);
        },
        async insertSeed(values) {
          const doc = encode(kind, values.id, values, values.revision || 1);
          if (values.updatedAt) doc.updatedAt = values.updatedAt;
          await collection.updateOne(
            { _id: doc._id },
            { $setOnInsert: doc },
            { ...options(), upsert: true },
          );
        },
        async replace(id, values, revision) {
          const doc = encode(kind, id, values, revision + 1);
          const result = await collection.replaceOne(
            { _id: id, revision },
            doc,
            options(),
          );
          if (!result.matchedCount) await conflict(id);
          return decode(doc);
        },
        async remove(id, revision) {
          const result = await collection.deleteOne(
            { _id: id, revision },
            options(),
          );
          if (!result.deletedCount) await conflict(id);
        },
        clear: (filter) => collection.deleteMany(filter, options()),
      };
    }
    async function transaction(work) {
      return client.withSession((session) =>
        session.withTransaction(() => context.run(session, work), {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
        }),
      );
    }
    repositories.exclusive = (group, work) =>
      transaction(async () => {
        // Competing edits on different records still share relationship and last-admin checks.
        await db
          .collection("writeGuards")
          .updateOne({ _id: group }, { $inc: { generation: 1 } }, options());
        return work();
      });
    repositories.once = (id, work) =>
      repositories.exclusive("bootstrap", async () => {
        if (await db.collection("migrations").findOne({ _id: id }, options()))
          return false;
        await work();
        await db
          .collection("migrations")
          .insertOne({ _id: id, appliedAt: new Date() }, options());
        return true;
      });
    repositories.receive = async (kind, values, submissionId, fingerprint) => {
      const insert = () =>
        repositories[kind].insert({
          ...values,
          submittedAt: new Date().toISOString(),
          status: "pending",
        });
      if (!submissionId) {
        await insert();
        return;
      }
      const key = kind + "/" + submissionId;
      const receipts = db.collection("receipts");
      // Upsert races on a new receipt can return E11000. The next transaction sees the winner.
      for (let attempt = 0; ; attempt++) {
        try {
          await transaction(async () => {
            const previous = await receipts.findOne({ _id: key }, options());
            if (previous && previous.expiresAt.getTime() > Date.now()) {
              if (previous.fingerprint !== fingerprint)
                fail(409, "Use a fresh submission ID for changed content.");
              return;
            }
            await receipts.replaceOne(
              { _id: key },
              { fingerprint, expiresAt: new Date(Date.now() + 45000) },
              { ...options(), upsert: true },
            );
            await insert();
          });
          return;
        } catch (err) {
          if (err.code !== 11000 || attempt > 1) throw err;
        }
      }
    };
    // Use the standard GridFS file/chunk format. GridFSBucket's upload stream
    // cannot join a transaction, so write the buffered upload with this session.
    async function writeAsset(metadata, bytes) {
      const chunkSize = 255 * 1024;
      const chunks = [];
      for (let offset = 0; offset < bytes.length; offset += chunkSize) {
        chunks.push({
          files_id: metadata.key,
          n: chunks.length,
          data: bytes.subarray(offset, offset + chunkSize),
        });
      }
      if (chunks.length) {
        await db.collection("assets.chunks").insertMany(chunks, options());
      }
      await db.collection("assets.files").insertOne(
        {
          _id: metadata.key,
          filename: metadata.key,
          length: bytes.length,
          chunkSize,
          uploadDate: new Date(),
        },
        options(),
      );
      await repositories.media.insert({ ...metadata, size: bytes.length });
    }
    repositories.seedImage = async (id, bytes) => {
      if (await repositories.media.get(id)) return;
      await writeAsset(
        {
          id,
          key: id + ".webp",
          ownerId: "initial-admin",
          mime: "image/webp",
          type: "image",
        },
        bytes,
      );
    };
    const bucket = new GridFSBucket(db, { bucketName: "assets" });
    const storage = {
      save: (metadata, bytes) => transaction(() => writeAsset(metadata, bytes)),
      open(key, range) {
        return bucket.openDownloadStream(
          key,
          range ? { start: range.start, end: range.end + 1 } : {},
        );
      },
    };
    return {
      repositories,
      storage,
      db,
      ping: () => db.command({ ping: 1 }),
      close: () => client.close(),
    };
  } catch (err) {
    await client?.close();
    const code =
      typeof err.code === "number" || /^[A-Z_]+$/.test(err.code || "")
        ? " (" + err.code + ")"
        : "";
    throw new Error(
      "MongoDB startup failed" +
        code +
        ". Check the backend URI, database access and network configuration.",
    );
  }
}
