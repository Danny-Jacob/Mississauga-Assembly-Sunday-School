import { publicExercise } from "./challenges.js";
const fields = {
  lessons: [
    "date",
    "reference",
    "theme",
    "ageGroup",
    "intro",
    "body",
    "points",
    "verse",
    "verseRef",
    "questions",
    "image",
    "imageAlt",
    "video",
    "resources",
  ],
  challenges: ["type", "difficulty", "reference", "lessonId", "instructions"],
  events: [
    "date",
    "category",
    "stage",
    "description",
    "image",
    "imageAlt",
    "gallery",
    "video",
  ],
  teachers: ["role", "bio", "ageGroup", "image", "imageAlt"],
  faqs: ["category", "answer"],
};
const publicKeys = {
  lessons: [
    "date",
    "reference",
    "theme",
    "ageGroup",
    "intro",
    "image",
    "imageAlt",
  ],
  challenges: fields.challenges,
  events: ["date", "category", "stage", "image", "imageAlt"],
  teachers: fields.teachers,
  faqs: fields.faqs,
};
export const pick = (record, keys) =>
  Object.fromEntries(keys.map((k) => [k, record[k]]));
export function project(kind, row, detail = false) {
  const result = pick(row, [
    "id",
    "title",
    "sample",
    ...(detail ? fields[kind] : publicKeys[kind]),
  ]);
  if (kind === "challenges" && detail)
    result.questions = row.questions.map((q) => publicExercise(row.type, q));
  return result;
}
export function pageOf(rows, query) {
  const total = rows.length;
  const pages = Math.ceil(total / query.limit);
  const page = Math.min(query.page, Math.max(1, pages));
  return {
    items: rows.slice((page - 1) * query.limit, page * query.limit),
    total,
    page,
    pages,
  };
}
export function filterRows(rows, query) {
  const term = query.q.toLowerCase();
  return rows.filter(
    (row) =>
      (!term ||
        [
          row.title,
          row.username,
          row.reference,
          row.theme,
          row.category,
          row.message,
          row.stage,
          row.intro,
        ].some(
          (s) => typeof s === "string" && s.toLowerCase().includes(term),
        )) &&
      ["ageGroup", "type", "difficulty", "stage", "category", "status"].every(
        (k) => !query[k] || row[k] === query[k],
      ),
  );
}
export function sortRows(kind, rows) {
  if (kind === "events")
    return rows.sort((a, b) =>
      a.stage === b.stage
        ? a.stage === "upcoming"
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date)
        : a.stage === "upcoming"
          ? -1
          : 1,
    );
  if (kind === "lessons")
    return rows.sort((a, b) => b.date.localeCompare(a.date));
  return rows;
}
export const safeSettings = (row) =>
  pick(row, [
    "pageCopy",
    "schoolName",
    "about",
    "faith",
    "announcement",
    "verse",
    "verseRef",
    "featuredLesson",
    "featuredChallenge",
    "featuredEvent",
  ]);
