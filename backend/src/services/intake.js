import { createHash } from "node:crypto";
import { fail } from "../lib/errors.js";
import { project, pageOf, filterRows, pick } from "./projections.js";
export function intakeService(repos) {
  async function record(kind, values, submissionId) {
    const fingerprint = createHash("sha256")
      .update(JSON.stringify(values))
      .digest("hex");
    await repos.receive(kind, values, submissionId, fingerprint);
    return { received: true };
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
      const faqs = (await repos.faqs.list({ status: "published" })).map((f) =>
        project("faqs", f),
      );
      const approved = (await repos.questions.list({ status: "approved" }))
        .filter((q) => q.answer)
        .map((q) => ({
          id: q.id,
          title: q.message,
          category: q.category,
          answer: q.answer,
          sample: q.sample === true,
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
