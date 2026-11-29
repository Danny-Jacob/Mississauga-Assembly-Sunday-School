import path from "node:path";
import { randomUUID } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, mkdtemp, writeFile, unlink, rm } from "node:fs/promises";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import { fail } from "../lib/errors.js";
export class TemporaryFileStorage {
  constructor(root) {
    this.root = root;
  }
  async init() {
    await mkdir(this.root, { recursive: true });
    this.directory = await mkdtemp(path.join(this.root, "session-"));
    return this;
  }
  async put(key, bytes) {
    await writeFile(path.join(this.directory, key), bytes, { flag: "wx" });
  }
  open(key, range) {
    return createReadStream(path.join(this.directory, key), range);
  }
  async remove(key) {
    await unlink(path.join(this.directory, key));
  }
  async close() {
    if (this.directory)
      await rm(this.directory, { recursive: true, force: true });
  }
}
const purposes = [
  "lesson-image",
  "lesson-video",
  "lesson-resource",
  "event-image",
  "event-video",
  "teacher-image",
];
export function allowPurpose(purpose, user) {
  if (!purposes.includes(purpose)) fail(404, "Unknown upload purpose.");
  if (user.role === "TEACHER" && !purpose.startsWith("lesson-"))
    fail(403, "This upload requires administrator access.");
}
export function references(kind, row) {
  if (kind === "lessons")
    return [
      [row.image, "image"],
      [row.video, "video"],
      ...(row.resources || []).map((r) => [r.url, "resource"]),
    ];
  if (kind === "events")
    return [
      [row.image, "image"],
      [row.video, "video"],
      ...(row.gallery || []).map((r) => [r.url, "image"]),
    ];
  return kind === "teachers" ? [[row.image, "image"]] : [];
}
export function mediaService(repos, storage) {
  async function published(id) {
    const url = "/api/media/" + id;
    const groups = await Promise.all(
      ["lessons", "events", "teachers"].map(async (k) =>
        (await repos[k].list()).some(
          (row) =>
            row.status === "published" &&
            references(k, row).some(([value]) => value === url),
        ),
      ),
    );
    return groups.some(Boolean);
  }
  return {
    async validate(kind, row, user) {
      for (const [url, type] of references(kind, row)) {
        if (!url?.startsWith("/api/media/")) continue;
        const id = url.slice(11);
        const meta = await repos.media.get(id);
        if (!meta || meta.type !== type)
          fail(422, "A linked upload is missing or has the wrong file type.");
        if (
          user.role !== "ADMIN" &&
          meta.ownerId !== user.id &&
          !(await published(id))
        )
          fail(403, "You cannot use this private upload.");
      }
    },
    async save(purpose, user, file) {
      allowPurpose(purpose, user);
      if (!file) fail(422, "Choose a file to upload.");
      const type = purpose.split("-")[1];
      const limit =
        (type === "image" ? 6 : type === "video" ? 30 : 8) * 1024 * 1024;
      if (file.size > limit)
        fail(
          413,
          "The selected file exceeds the " +
            limit / (1024 * 1024) +
            " MB limit.",
        );
      let detected;
      try {
        detected = await fileTypeFromBuffer(file.buffer);
      } catch {
        fail(415, "The file contents could not be identified.");
      }
      const allowed = {
        image: ["image/jpeg", "image/png", "image/webp"],
        video: ["video/mp4", "video/webm"],
        resource: ["application/pdf"],
      };
      if (
        !detected ||
        !allowed[type].includes(detected.mime) ||
        file.mimetype !== detected.mime
      )
        fail(415, "The file contents must match a supported file type.");
      let bytes = file.buffer,
        ext = detected.ext,
        mime = detected.mime;
      if (type === "image") {
        try {
          bytes = await sharp(bytes, { limitInputPixels: 32_000_000 })
            .rotate()
            .resize({
              width: 1600,
              height: 1600,
              fit: "inside",
              withoutEnlargement: true,
            })
            .webp({ quality: 82 })
            .toBuffer();
        } catch {
          fail(415, "This image cannot be decoded safely.");
        }
        mime = "image/webp";
        ext = "webp";
      }
      const id = randomUUID(),
        key = id + "." + ext;
      await storage.put(key, bytes);
      try {
        await repos.media.insert({
          id,
          key,
          mime,
          type,
          size: bytes.length,
          ownerId: user.id,
        });
      } catch (e) {
        await storage.remove(key);
        throw e;
      }
      return { url: "/api/media/" + id, type, size: bytes.length };
    },
    async serve(req, res, user) {
      const meta = await repos.media.get(req.params.id);
      if (
        !meta ||
        (!(await published(meta.id)) &&
          !(user && (user.role === "ADMIN" || user.id === meta.ownerId)))
      )
        fail(404, "Media not found.");
      res.set({
        "Cache-Control": "private, no-store",
        "Content-Type": meta.mime,
        "Accept-Ranges": "bytes",
        "Cross-Origin-Resource-Policy": "cross-origin",
      });
      if (meta.type === "resource") res.attachment("lesson-resource.pdf");
      let range;
      if (req.headers.range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range);
        if (!m || (!m[1] && !m[2]))
          return res
            .status(416)
            .set("Content-Range", "bytes */" + meta.size)
            .end();
        const start = m[1]
          ? Number(m[1])
          : Math.max(0, meta.size - Number(m[2]));
        const end =
          m[1] && m[2] ? Math.min(Number(m[2]), meta.size - 1) : meta.size - 1;
        if (start < 0 || end < start || start >= meta.size)
          return res
            .status(416)
            .set("Content-Range", "bytes */" + meta.size)
            .end();
        range = { start, end };
        res
          .status(206)
          .set("Content-Range", "bytes " + start + "-" + end + "/" + meta.size);
      }
      res.set(
        "Content-Length",
        String(range ? range.end - range.start + 1 : meta.size),
      );
      if (req.method === "HEAD") return res.end();
      const stream = storage.open(meta.key, range);
      stream.on("error", () => res.destroy());
      res.on("close", () => stream.destroy());
      stream.pipe(res);
    },
  };
}
