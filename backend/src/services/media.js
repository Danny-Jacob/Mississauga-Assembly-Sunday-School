import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { fileTypeFromBuffer } from "file-type";
import { fail } from "../lib/errors.js";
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
    for (const kind of ["lessons", "events", "teachers"]) {
      const rows = await repos[kind].list({ status: "published" });
      if (
        rows.some((row) =>
          references(kind, row).some(([value]) => value === url),
        )
      )
        return true;
    }
    return false;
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
      await storage.save({ id, key, mime, type, ownerId: user.id }, bytes);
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
