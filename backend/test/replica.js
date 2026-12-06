import { MongoClient } from "mongodb";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { access, mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import net from "node:net";
import { setTimeout as delay } from "node:timers/promises";

async function mongodBinary() {
  if (process.env.MONGOD_BINARY) return process.env.MONGOD_BINARY;
  if (process.platform === "win32" && process.env.ProgramFiles) {
    const editions = path.join(process.env.ProgramFiles, "MongoDB", "Server");
    const versions = await readdir(editions).catch(() => []);
    versions.sort((a, b) => b.localeCompare(a, "en", { numeric: true }));
    for (const version of versions) {
      const exe = path.join(editions, version, "bin", "mongod.exe");
      if (
        await access(exe).then(
          () => true,
          () => false,
        )
      )
        return exe;
    }
  }
  return "mongod";
}

export async function testReplica() {
  if (process.env.MONGODB_TEST_URI)
    return { uri: process.env.MONGODB_TEST_URI, close: async () => {} };
  const socket = net.createServer().listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  const directory = await mkdtemp(
    path.join(tmpdir(), "sunday-school-replica-"),
  );
  const host = "127.0.0.1:" + port;
  const binary = await mongodBinary();
  const child = spawn(
    binary,
    [
      "--dbpath",
      directory,
      "--port",
      String(port),
      "--bind_ip",
      "127.0.0.1",
      "--replSet",
      "ssQA",
      "--logpath",
      path.join(directory, "mongo.log"),
    ],
    { windowsHide: true, stdio: "ignore" },
  );
  const exited = new Promise((resolve) => {
    child.once("exit", resolve);
    child.once("error", resolve);
  });
  async function close() {
    if (child.pid && child.exitCode === null && child.signalCode === null)
      child.kill();
    await exited;
    if (
      path.dirname(directory) === path.resolve(tmpdir()) &&
      path.basename(directory).startsWith("sunday-school-replica-")
    ) {
      await rm(directory, {
        recursive: true,
        force: true,
        maxRetries: 5,
        retryDelay: 300,
      });
    }
  }
  const admin = new MongoClient(
    "mongodb://" + host + "/?directConnection=true",
    { serverSelectionTimeoutMS: 15000 },
  );
  try {
    await Promise.race([
      admin.connect(),
      exited.then(() => {
        throw Error(
          "Test mongod failed to start. Set MONGOD_BINARY or MONGODB_TEST_URI.",
        );
      }),
    ]);
    await admin
      .db("admin")
      .command({
        replSetInitiate: { _id: "ssQA", members: [{ _id: 0, host }] },
      });
    for (let i = 0; i < 150; i++) {
      if ((await admin.db("admin").command({ hello: 1 })).isWritablePrimary)
        return { uri: "mongodb://" + host + "/?replicaSet=ssQA", close };
      await delay(100);
    }
    throw Error("Test replica set did not elect a primary.");
  } catch (error) {
    await close();
    throw error;
  } finally {
    await admin.close();
  }
}
