import { createHash } from "node:crypto";
import { fail } from "../lib/errors.js";
import { project, pageOf, filterRows, pick } from "./projections.js";
export function intakeService(repos) {
  const recent = new Map();
  async function record(kind, values, submissionId) {
    const now = Date.now();
    for (const [key, entry] of recent)
      if (entry.expiresAt <= now) recent.delete(key);
    async function insert() {
      await repos[kind].insert({
        ...values,
        status: "pending",
        submittedAt: new Date().toISOString(),
      });
      return { received: true };
    }
    if (!submissionId) return insert();
    const key = kind + ":" + submissionId;
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(values))
      .digest("hex");
    const previous = recent.get(key);
    if (previous) {
      if (previous.fingerprint !== fingerprint)
        fail(409, "Use a fresh submission ID for changed content.");
      return previous.receipt;
    }
    const entry = { fingerprint, receipt: insert(), expiresAt: Infinity };
    recent.set(key, entry);
    try {
      const receipt = await entry.receipt;
      entry.expiresAt = Date.now() + 45000;
      return receipt;
    } catch (err) {
      recent.delete(key);
      throw err;
    }
  }
  return {
    prayer: (v) =>
      record(
        "prayers",
        {
          name: v.anonymous ? "" : v.name,
          email: v.anonymous ? "" : v.email,
          anonymous: v.anonymous,
          message: v.message,
        },
        v.submissionId,
      ),
    question: (v) =>
      record(
        "questions",
        { name: v.name, category: v.category, message: v.message, answer: "" },
        v.submissionId,
      ),
    async publicQuestions(query) {
      const faqs = (await repos.faqs.list())
        .filter((f) => f.status === "published")
        .map((f) => project("faqs", f));
      const approved = (await repos.questions.list())
        .filter((q) => q.status === "approved" && q.answer)
        .map((q) => ({
          id: q.id,
          title: q.message,
          category: q.category,
          answer: q.answer,
          sample: false,
        }));
      return pageOf(filterRows([...faqs, ...approved], query), query);
    },
    async list(kind, query) {
      return pageOf(
        filterRows(
          (await repos[kind].list()).sort((a, b) =>
            b.submittedAt.localeCompare(a.submittedAt),
          ),
          query,
        ),
        query,
      );
    },
    async update(kind, id, v) {
      const row = await repos[kind].get(id);
      if (!row) fail(404, "Submission not found.");
      return repos[kind].replace(
        id,
        {
          ...row,
          ...pick(
            v,
            kind === "prayers"
              ? ["status"]
              : ["message", "category", "answer", "status"],
          ),
        },
        v.revision,
      );
    },
    async remove(kind, id, revision) {
      await repos[kind].remove(id, revision);
    },
  };
}
