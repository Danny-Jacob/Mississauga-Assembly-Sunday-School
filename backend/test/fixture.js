import request from "supertest";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../src/app.js";
import { contentSchemas } from "../src/validators/content.js";
export const headers = { "X-Sunday-School": "web" };
export async function fixture(t, overrides = {}) {
  const root = await mkdtemp(path.join(tmpdir(), "assembly-test-"));
  const accounts = ["ADMIN", "TEACHER"].map((role) => ({
    role,
    username: role.toLowerCase() + "-" + randomBytes(4).toString("hex"),
    password: randomBytes(22).toString("hex"),
  }));
  const cfg = {
    production: false,
    origins: ["http://localhost:5173"],
    sameSite: "lax",
    hours: 1,
    proxy: 0,
    sample: true,
    uploads: root,
    accounts,
    rounds: 4,
    logging: false,
    ...overrides,
  };
  const ctx = await createApp(cfg);
  t.after(async () => {
    await ctx.close();
    await rm(root, { recursive: true, force: true });
  });
  const api = request(ctx.app);
  async function sign(role) {
    const agent = request.agent(ctx.app);
    const { username, password } = accounts.find((a) => a.role === role);
    await agent
      .post("/api/auth/login")
      .set(headers)
      .send({ username, password })
      .expect(200);
    return agent;
  }
  return { ...ctx, api, accounts, sign, cfg };
}
export function editable(kind, row) {
  return Object.fromEntries(
    Object.keys(contentSchemas[kind].shape).map((k) => [k, row[k]]),
  );
}
export const contentPath = (kind, id = "") =>
  "/api/staff/content/" + kind + (id ? "/" + id : "");
