import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { fixture, headers } from "./fixture.js";
test("login, current staff session, logout and revoked cookie", async (t) => {
  const { api, accounts } = await fixture(t);
  const { username, password } = accounts[0];
  await api
    .post("/api/auth/login")
    .set(headers)
    .send({ username, password: "incorrect" })
    .expect(401);
  const login = await api
    .post("/api/auth/login")
    .set(headers)
    .send({ username, password })
    .expect(200);
  const cookie = login.headers["set-cookie"][0];
  assert.match(cookie, /HttpOnly/);
  assert.match(cookie, /SameSite=Lax/);
  assert.doesNotMatch(JSON.stringify(login.body), /password|Hash/);
  const saved = cookie.split(";")[0];
  await api.get("/api/auth/session").set("Cookie", saved).expect(200);
  await api
    .post("/api/auth/logout")
    .set(headers)
    .set("Cookie", saved)
    .send({})
    .expect(200);
  await api.get("/api/auth/session").set("Cookie", saved).expect(401);
});
test("auth expiry and production cookie attributes", async (t) => {
  const f = await fixture(t, { production: true, hours: 0.0002 });
  const { username, password } = f.accounts[0];
  const response = await f.api
    .post("/api/auth/login")
    .set(headers)
    .send({ username, password });
  assert.match(response.headers["set-cookie"][0], /Secure/);
  const [s] = await f.repositories.sessions.list();
  await f.repositories.sessions.replace(
    s.id,
    { ...s, expires: Date.now() - 1 },
    s.revision,
  );
  await f.api
    .get("/api/auth/session")
    .set("Cookie", response.headers["set-cookie"][0].split(";")[0])
    .expect(401);
});
test("private collections and settings require administrator permissions", async (t) => {
  const { api, sign } = await fixture(t);
  const teacher = await sign("TEACHER");
  for (const path of [
    "prayers",
    "questions",
    "accounts",
    "settings",
    "content/events",
    "content/teachers",
    "content/faqs",
    "options/events",
  ]) {
    await api.get("/api/staff/" + path).expect(401);
    await teacher.get("/api/staff/" + path).expect(403);
  }
  const summary = (await teacher.get("/api/staff/overview").expect(200)).body
    .data;
  assert.equal(summary.counts.pendingPrayers, undefined);
  assert.equal(summary.counts.pendingQuestions, undefined);
});
test("account updates revoke sessions and enforce role and active state", async (t) => {
  const { api, sign, accounts } = await fixture(t);
  const admin = await sign("ADMIN"),
    teacher = await sign("TEACHER");
  const { items } = (await admin.get("/api/staff/accounts")).body.data;
  const row = items.find((a) => a.role === "TEACHER");
  const record = {
    username: row.username,
    role: row.role,
    active: false,
    password: "",
  };
  const updated = await admin
    .put("/api/staff/accounts/" + row.id)
    .set(headers)
    .send({ record, revision: row.revision })
    .expect(200);
  await teacher.get("/api/auth/session").expect(401);
  await api
    .post("/api/auth/login")
    .set(headers)
    .send({ username: accounts[1].username, password: accounts[1].password })
    .expect(401);
  await admin
    .put("/api/staff/accounts/" + row.id)
    .set(headers)
    .send({
      record: { ...record, active: true, role: "ADMIN" },
      revision: updated.body.data.revision,
    })
    .expect(200);
  const elevated = await sign("TEACHER");
  await elevated.get("/api/staff/prayers").expect(200);
});
test("staff account creation, uniqueness, deletion and self-protection", async (t) => {
  const { sign } = await fixture(t);
  const admin = await sign("ADMIN");
  const { data: me } = (await admin.get("/api/auth/session")).body;
  const record = {
    username: "new-teacher",
    role: "TEACHER",
    active: true,
    password: randomBytes(24).toString("hex"),
  };
  const created = (
    await admin
      .post("/api/staff/accounts")
      .set(headers)
      .send({ record })
      .expect(201)
  ).body.data;
  assert.equal(created.passwordHash, undefined);
  await admin
    .post("/api/staff/accounts")
    .set(headers)
    .send({ record })
    .expect(409);
  await admin
    .delete("/api/staff/accounts/" + me.id)
    .set(headers)
    .send({ revision: me.revision })
    .expect(409);
  await admin
    .delete("/api/staff/accounts/" + created.id)
    .set(headers)
    .send({ revision: created.revision })
    .expect(200);
});
test("exact origins, request verification, validation, rate limit and safe error envelopes", async (t) => {
  const { api } = await fixture(t);
  await api
    .get("/api/health")
    .set("Origin", "https://unconfigured.example")
    .expect(403);
  const ok = await api
    .get("/api/health")
    .set("Origin", "http://localhost:5173")
    .expect(200);
  assert.equal(
    ok.headers["access-control-allow-origin"],
    "http://localhost:5173",
  );
  await api
    .post("/api/public/prayers")
    .send({ message: "Please pray" })
    .expect(403);
  const bad = await api
    .post("/api/public/prayers")
    .set(headers)
    .send({ message: "x" })
    .expect(422);
  assert.ok(bad.body.error.fields.message);
  assert.equal(bad.body.error.stack, undefined);
  await api.get("/api/unknown").expect(404);
  await api
    .post("/api/public/prayers")
    .set(headers)
    .type("json")
    .send("{")
    .expect(400);
  for (let i = 0; i < 12; i++)
    await api
      .post("/api/public/questions")
      .set(headers)
      .send({
        category: "General Questions",
        message: "Practice question " + i + "?",
      });
  await api
    .post("/api/public/questions")
    .set(headers)
    .send({ category: "General Questions", message: "Another question?" })
    .expect(429);
});
