import { fail } from "../lib/errors.js";
import { kinds, settingsSchema } from "../validators/content.js";
import {
  project,
  safeSettings,
  filterRows,
  sortRows,
  pageOf,
} from "./projections.js";
const teaching = new Set(["lessons", "challenges"]);
const featuredFields = {
  lessons: "featuredLesson",
  challenges: "featuredChallenge",
  events: "featuredEvent",
};
export function checkKind(kind, user) {
  if (!kinds.includes(kind)) fail(404, "Collection not found.");
  if (user.role !== "ADMIN" && !teaching.has(kind))
    fail(403, "Administrator access is required.");
}
function canRead(row, user) {
  return (
    user.role === "ADMIN" ||
    row.status === "published" ||
    row.ownerId === user.id
  );
}
export function contentService(repos, media) {
  const published = async (kind) =>
    sortRows(kind, await repos[kind].list({ status: "published" }));
  const isPublic = async (kind, id) =>
    id ? (await repos[kind].get(id))?.status === "published" : false;
  async function requirePublished(kind, id) {
    const row = await repos[kind].get(id);
    if (!row || row.status !== "published")
      fail(404, "This page is unavailable or has not been published.");
    return row;
  }
  async function staffRead(kind, id, user) {
    checkKind(kind, user);
    const row = await repos[kind].get(id);
    if (!row || !canRead(row, user)) fail(404, "Record not found.");
    return row;
  }
  const exclusive = (work) => repos.exclusive("editorial", work);
  async function clearFeatured(kind, id) {
    const field = featuredFields[kind];
    if (!field) return;
    const settings = await repos.settings.get("site");
    if (settings[field] === id) {
      await repos.settings.replace(
        "site",
        { ...settings, [field]: "" },
        settings.revision,
      );
    }
  }
  async function safeChallenge(row, detail = false) {
    const result = project("challenges", row, detail);
    if (row.lessonId && !(await isPublic("lessons", row.lessonId)))
      result.lessonId = "";
    return result;
  }
  return {
    requirePublished,
    staffRead,
    async publicList(kind, query) {
      const list = pageOf(filterRows(await published(kind), query), query);
      list.items = await Promise.all(
        list.items.map((r) =>
          kind === "challenges" ? safeChallenge(r) : project(kind, r),
        ),
      );
      return list;
    },
    async detail(kind, id) {
      const row = await requirePublished(kind, id);
      if (kind === "challenges") return safeChallenge(row, true);
      const dto = project(kind, row, true);
      if (kind === "lessons")
        dto.challenges = (await published("challenges"))
          .filter((c) => c.lessonId === id)
          .map((c) => project("challenges", c));
      return dto;
    },
    async about() {
      const s = await repos.settings.get("site");
      return {
        settings: safeSettings(s),
        teachers: (await published("teachers")).map((t) =>
          project("teachers", t),
        ),
      };
    },
    async home() {
      const [settings, ls, cs, es, ts] = await Promise.all([
        repos.settings.get("site"),
        ...["lessons", "challenges", "events", "teachers"].map(published),
      ]);
      const choose = (rows, id) => rows.find((r) => r.id === id) || rows[0];
      const l = choose(ls, settings.featuredLesson),
        c = choose(cs, settings.featuredChallenge);
      const prioritized = [...es].sort(
        (a, b) =>
          Number(b.id === settings.featuredEvent) -
          Number(a.id === settings.featuredEvent),
      );
      return {
        settings: safeSettings(settings),
        lesson: l ? project("lessons", l) : null,
        challenge: c ? await safeChallenge(c) : null,
        upcoming: prioritized
          .filter((e) => e.stage === "upcoming")
          .slice(0, 3)
          .map((e) => project("events", e)),
        previous: prioritized
          .filter((e) => e.stage === "completed")
          .slice(0, 3)
          .map((e) => project("events", e)),
        teachers: ts.slice(0, 4).map((t) => project("teachers", t)),
      };
    },
    async staffList(kind, query, user) {
      checkKind(kind, user);
      return pageOf(
        filterRows(
          (await repos[kind].list())
            .filter((r) => canRead(r, user))
            .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
          query,
        ),
        query,
      );
    },
    async options(kind, user, status) {
      checkKind(kind, user);
      return (await repos[kind].list())
        .filter((r) => canRead(r, user) && (!status || r.status === status))
        .map((r) => ({
          id: r.id,
          title: r.title,
          revision: r.revision,
          lessonId: r.lessonId || "",
        }));
    },
    assignChallenge: (lessonId, challengeId, revision) =>
      exclusive(async () => {
        const lesson = await repos.lessons.get(lessonId),
          challenge = await repos.challenges.get(challengeId);
        if (!lesson || !challenge) fail(404, "Lesson or challenge not found.");
        if (challenge.status === "published" && lesson.status !== "published")
          fail(
            422,
            "Publish the lesson before linking this published challenge.",
          );
        return repos.challenges.replace(
          challengeId,
          { ...challenge, lessonId },
          revision,
        );
      }),
    save: (kind, id, input, revision, user) =>
      exclusive(async () => {
        checkKind(kind, user);
        const old = id ? await staffRead(kind, id, user) : null;
        if (
          user.role !== "ADMIN" &&
          ((old &&
            (old.ownerId !== user.id ||
              !["draft", "review"].includes(old.status))) ||
            !["draft", "review"].includes(input.status))
        )
          fail(
            403,
            "Teachers can save their own drafts and submit them for review.",
          );
        if (kind === "challenges" && input.lessonId) {
          const lesson = await repos.lessons.get(input.lessonId);
          if (!lesson || !canRead(lesson, user))
            fail(422, "Choose an available lesson.", {
              lessonId: "This lesson is unavailable.",
            });
          if (input.status === "published" && lesson.status !== "published")
            fail(422, "Publish the associated lesson first.", {
              lessonId: "This lesson is not published.",
            });
        }
        await media.validate(kind, input, user);
        if (old?.status === "published" && input.status !== "published")
          await clearFeatured(kind, id);
        const row = { ...input, ownerId: old?.ownerId || user.id };
        return id
          ? repos[kind].replace(id, row, revision)
          : repos[kind].insert(row);
      }),
    remove: (kind, id, revision, user) =>
      exclusive(async () => {
        checkKind(kind, user);
        const old = await staffRead(kind, id, user);
        if (
          user.role !== "ADMIN" &&
          (old.ownerId !== user.id ||
            old.status !== "draft" ||
            kind !== "challenges")
        )
          fail(403, "Administrator access is required to delete this record.");
        if (
          kind === "lessons" &&
          (await repos.challenges.list()).some((c) => c.lessonId === id)
        )
          fail(
            409,
            "Reassign or unlink this lesson’s challenges before deleting it.",
          );
        await repos[kind].remove(id, revision);
        await clearFeatured(kind, id);
      }),
    async settings() {
      return repos.settings.get("site");
    },
    saveSettings: (input, revision) =>
      exclusive(async () => {
        const next = settingsSchema.parse(input);
        for (const [kind, field] of Object.entries(featuredFields))
          if (next[field] && !(await isPublic(kind, next[field])))
            fail(422, "Only published content can be featured.", {
              [field]: "Choose published content.",
            });
        if (next.pageCopy === undefined) next.pageCopy = (await repos.settings.get("site")).pageCopy || {};
        return repos.settings.replace("site", next, revision);
      }),
    async overview(user) {
      const groups = user.role === "ADMIN" ? kinds : [...teaching];
      const lists = await Promise.all(
        groups.map(async (k) => [
          k,
          (await repos[k].list()).filter((r) => canRead(r, user)),
        ]),
      );
      const by = Object.fromEntries(lists);
      const recent = lists
        .flatMap(([kind, rows]) =>
          rows.map((r) => ({
            kind,
            id: r.id,
            title: r.title,
            updatedAt: r.updatedAt,
            status: r.status,
          })),
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .slice(0, 8);
      const counts = {
        publishedLessons: by.lessons.filter((r) => r.status === "published")
          .length,
        challenges: by.challenges.length,
      };
      if (user.role === "ADMIN") {
        counts.events = by.events.length;
        counts.pendingQuestions = (await repos.questions.list()).filter(
          (r) => r.status === "pending",
        ).length;
        counts.pendingPrayers = (await repos.prayers.list()).filter(
          (r) => r.status === "pending",
        ).length;
      } else
        counts.ownDrafts = lists
          .flatMap(([, rows]) => rows)
          .filter((r) => r.ownerId === user.id && r.status === "draft").length;
      return { counts, recent };
    },
  };
}
