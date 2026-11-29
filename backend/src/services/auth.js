import { randomBytes, createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import { fail } from "../lib/errors.js";
import { pick } from "./projections.js";
const digest = (s) => createHash("sha256").update(s).digest("hex");
export const safeAccount = (row) =>
  pick(row, ["id", "username", "role", "active", "revision"]);
export async function createAuth(repos, config) {
  const rounds = config.rounds || 12;
  const dummy = await bcrypt.hash(randomBytes(32).toString("hex"), rounds);
  for (const seed of config.accounts) {
    const passwordHash = await bcrypt.hash(seed.password, rounds);
    await repos.accounts.insert({
      id: "initial-" + seed.role.toLowerCase(),
      username: seed.username,
      role: seed.role,
      passwordHash,
      active: true,
    });
  }
  const cookieName = "ss_session";
  const maxAge = config.hours * 3600000;
  const options = {
    httpOnly: true,
    secure: config.production,
    sameSite: config.sameSite,
    path: "/api",
  };
  const cookieValue = (req) =>
    (req.headers.cookie || "")
      .split(";")
      .map((c) => c.trim())
      .find((c) => c.startsWith(cookieName + "="))
      ?.slice(cookieName.length + 1) || "";
  let serial = Promise.resolve();
  function exclusive(fn) {
    const result = serial.then(fn);
    serial = result.catch(() => {});
    return result;
  }
  async function current(req) {
    const token = cookieValue(req);
    if (!/^[a-f0-9]{64}$/.test(token)) return null;
    const s = await repos.sessions.get(digest(token));
    if (!s || s.expires <= Date.now()) return null;
    const account = await repos.accounts.get(s.accountId);
    return account?.active && account.revision === s.accountRevision
      ? safeAccount(account)
      : null;
  }
  return {
    current,
    async login(req, res, input) {
      const row = (await repos.accounts.list()).find(
        (a) => a.username.toLowerCase() === input.username.toLowerCase(),
      );
      const valid = await bcrypt.compare(
        input.password,
        row?.passwordHash || dummy,
      );
      if (!valid || !row?.active)
        fail(401, "The username or password is incorrect.");
      const old = cookieValue(req);
      if (old) await repos.sessions.clearWhere((s) => s.id === digest(old));
      const token = randomBytes(32).toString("hex");
      await repos.sessions.clearWhere((s) => s.expires <= Date.now());
      await repos.sessions.insert({
        id: digest(token),
        accountId: row.id,
        accountRevision: row.revision,
        expires: Date.now() + maxAge,
      });
      res.cookie(cookieName, token, { ...options, maxAge });
      return safeAccount(row);
    },
    async logout(req, res) {
      const token = cookieValue(req);
      if (token) await repos.sessions.clearWhere((s) => s.id === digest(token));
      res.clearCookie(cookieName, options);
    },
    protect: async (req, _res, next) => {
      const user = await current(req);
      if (!user) fail(401, "Your session has expired. Please sign in again.");
      req.staff = user;
      next();
    },
    accounts: async () => (await repos.accounts.list()).map(safeAccount),
    save: (actor, id, input, revision) =>
      exclusive(async () => {
        const rows = await repos.accounts.list();
        const old = id ? rows.find((a) => a.id === id) : null;
        if (id && !old) fail(404, "Account not found.");
        if (
          rows.some(
            (a) =>
              a.id !== id &&
              a.username.toLowerCase() === input.username.toLowerCase(),
          )
        )
          fail(409, "That username is already in use.");
        if (id === actor.id && (input.role !== actor.role || !input.active))
          fail(409, "Another administrator must change your access.");
        if (
          old?.role === "ADMIN" &&
          old.active &&
          (input.role !== "ADMIN" || !input.active) &&
          !rows.some((a) => a.id !== id && a.role === "ADMIN" && a.active)
        )
          fail(409, "Keep at least one active administrator.");
        if (!old && !input.password)
          fail(422, "Set a password for the new account.", {
            password: "A password is required.",
          });
        const passwordHash = input.password
          ? await bcrypt.hash(input.password, rounds)
          : old.passwordHash;
        const values = {
          username: input.username,
          role: input.role,
          active: input.active,
          passwordHash,
        };
        const row = id
          ? await repos.accounts.replace(id, values, revision)
          : await repos.accounts.insert(values);
        if (id) await repos.sessions.clearWhere((s) => s.accountId === id);
        return safeAccount(row);
      }),
    remove: (actor, id, revision) =>
      exclusive(async () => {
        if (id === actor.id) fail(409, "You cannot delete your own account.");
        const rows = await repos.accounts.list();
        const old = rows.find((a) => a.id === id);
        if (
          old?.role === "ADMIN" &&
          old.active &&
          !rows.some((a) => a.id !== id && a.role === "ADMIN" && a.active)
        )
          fail(409, "Keep at least one active administrator.");
        await repos.accounts.remove(id, revision);
        await repos.sessions.clearWhere((s) => s.accountId === id);
      }),
  };
}
export function adminOnly(req, _res, next) {
  if (req.staff.role !== "ADMIN")
    fail(403, "Administrator access is required.");
  next();
}
