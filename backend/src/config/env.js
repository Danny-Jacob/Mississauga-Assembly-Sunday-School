import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
const root = fileURLToPath(new URL("../../", import.meta.url));
export function readConfig(input = process.env) {
  if (input === process.env)
    dotenv.config({ path: path.join(root, ".env"), quiet: true });
  const schema = z.object({
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    PORT: z.coerce.number().int().min(1).max(65535).default(4100),
    HOST: z.string().optional(),
    FRONTEND_ORIGINS: z
      .string()
      .default("http://localhost:5173,http://127.0.0.1:5173"),
    SESSION_HOURS: z.coerce.number().min(0.05).max(24).default(8),
    COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(3).default(0),
    ADMIN_USERNAME: z.string().trim().min(3).max(64),
    ADMIN_PASSWORD: z
      .string()
      .min(12)
      .refine((s) => Buffer.byteLength(s) <= 72),
    TEACHER_USERNAME: z.string().trim().min(3).max(64),
    TEACHER_PASSWORD: z
      .string()
      .min(12)
      .refine((s) => Buffer.byteLength(s) <= 72),
    UPLOAD_DIR: z.string().optional(),
    SEED_SAMPLES: z.enum(["true", "false"]).default("true"),
  });
  const parsed = schema.safeParse(input);
  if (!parsed.success)
    throw new Error(
      "Check backend environment settings: " +
        [...new Set(parsed.error.issues.map((i) => i.path[0]))].join(", ") +
        ". Run npm run setup for local development.",
    );
  const v = parsed.data;
  const production = v.NODE_ENV === "production";
  const origins = v.FRONTEND_ORIGINS.split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (
    !origins.length ||
    origins.some((s) => {
      try {
        const u = new URL(s);
        return (
          u.origin !== s ||
          !["https:", "http:"].includes(u.protocol) ||
          (production && u.protocol !== "https:")
        );
      } catch {
        return true;
      }
    })
  )
    throw new Error(
      "FRONTEND_ORIGINS must list exact permitted frontend origins.",
    );
  if (v.ADMIN_USERNAME.toLowerCase() === v.TEACHER_USERNAME.toLowerCase())
    throw new Error("Staff usernames must be distinct.");
  if (v.COOKIE_SAME_SITE === "none" && !production)
    throw new Error("SameSite=None requires production HTTPS.");
  return {
    production,
    port: v.PORT,
    host: v.HOST || (production ? "0.0.0.0" : "127.0.0.1"),
    origins,
    hours: v.SESSION_HOURS,
    sameSite: v.COOKIE_SAME_SITE,
    proxy: v.TRUST_PROXY_HOPS,
    sample: v.SEED_SAMPLES === "true",
    uploads: v.UPLOAD_DIR
      ? path.resolve(v.UPLOAD_DIR)
      : path.join(root, "uploads"),
    accounts: [
      { username: v.ADMIN_USERNAME, password: v.ADMIN_PASSWORD, role: "ADMIN" },
      {
        username: v.TEACHER_USERNAME,
        password: v.TEACHER_PASSWORD,
        role: "TEACHER",
      },
    ],
  };
}
