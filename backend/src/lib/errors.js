import { ZodError } from "zod";
export class HttpError extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}
export function fail(status, message, fields) {
  throw new HttpError(status, message, fields);
}
export function errorHandler(err, _req, res, _next) {
  let status = 500,
    message = "Something went wrong. Please try again.",
    fields = {};
  if (err instanceof ZodError) {
    status = 422;
    message = "Please check the highlighted fields.";
    for (const item of err.issues) {
      fields[item.path.join(".") || "form"] ??= item.message;
    }
  } else if (err.code === 11000) {
    status = 409;
    message = "This record already exists.";
  } else if (
    [
      "MongoNetworkError",
      "MongoNetworkTimeoutError",
      "MongoServerSelectionError",
      "MongoNotConnectedError",
    ].includes(err.name)
  ) {
    status = 503;
    message = "Database unavailable.";
  } else if (err instanceof HttpError) {
    ({ status, message, fields } = err);
  } else if (
    err.code === "LIMIT_FILE_SIZE" ||
    err.type === "entity.too.large"
  ) {
    status = 413;
    message = "This file or request exceeds the size limit.";
  } else if (err.name === "MulterError" || err.type === "entity.parse.failed") {
    status = 400;
    message = "The request could not be read.";
  } else if (
    err.type === "encoding.unsupported" ||
    err.type === "charset.unsupported"
  ) {
    status = 415;
    message = "Unsupported request encoding.";
  }
  if (res.headersSent) return _next(err);
  res
    .set("Cache-Control", "no-store")
    .status(status)
    .json({ error: { message, fields } });
}
export const ok = (res, data, status = 200) =>
  res.status(status).json({ data });
