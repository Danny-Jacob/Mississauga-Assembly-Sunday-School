import { randomUUID } from "node:crypto";
import { fail } from "../lib/errors.js";
/** Async adapter contract: list/get/insert/replace/remove/clearWhere. All reads are copies.
 * replace and remove compare revision atomically. Persistent adapters must preserve this guarantee.
 */
export class MemoryRepository {
  #rows = new Map();
  constructor(items = []) {
    for (const item of items) {
      const row = {
        revision: 1,
        updatedAt: new Date().toISOString(),
        ...structuredClone(item),
      };
      this.#rows.set(row.id, row);
    }
  }
  async list() {
    return Array.from(this.#rows.values(), (x) => structuredClone(x));
  }
  async get(id) {
    const row = this.#rows.get(id);
    return row ? structuredClone(row) : null;
  }
  async insert(data) {
    const row = {
      ...structuredClone(data),
      id: data.id || randomUUID(),
      revision: 1,
      updatedAt: new Date().toISOString(),
    };
    if (this.#rows.has(row.id)) fail(409, "This record already exists.");
    this.#rows.set(row.id, row);
    return structuredClone(row);
  }
  async replace(id, data, revision) {
    const previous = this.#rows.get(id);
    if (!previous) fail(404, "Record not found.");
    if (previous.revision !== revision)
      fail(
        409,
        "Another staff member changed this record. Reload it before saving.",
      );
    const row = {
      ...structuredClone(data),
      id,
      revision: revision + 1,
      updatedAt: new Date().toISOString(),
    };
    this.#rows.set(id, row);
    return structuredClone(row);
  }
  async remove(id, revision) {
    const row = this.#rows.get(id);
    if (!row) fail(404, "Record not found.");
    if (row.revision !== revision)
      fail(409, "This record changed. Reload it before deleting.");
    this.#rows.delete(id);
  }
  async clearWhere(test) {
    for (const [id, row] of this.#rows) if (test(row)) this.#rows.delete(id);
  }
}
export function makeRepositories(seed) {
  return Object.fromEntries(
    [
      "lessons",
      "challenges",
      "events",
      "teachers",
      "faqs",
      "settings",
      "prayers",
      "questions",
      "accounts",
      "sessions",
      "media",
    ].map((k) => [k, new MemoryRepository(seed[k] || [])]),
  );
}
