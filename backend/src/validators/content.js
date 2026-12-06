import { z } from "zod";
export const kinds = ["lessons", "challenges", "events", "teachers", "faqs"];
export const categories = [
  "Bible and Scripture",
  "Sunday School Lessons",
  "Christian Living",
  "General Questions",
];
export const ages = ["All ages", "Ages 4–6", "Ages 7–9", "Ages 10–12"];
export const activities = [
  "blanks",
  "choice",
  "sequence",
  "match",
  "boolean",
  "words",
];
export const status = z.enum(["draft", "review", "published", "archived"]);
const str = (n = 240) => z.string().trim().max(n);
const required = (n = 240) => str(n).min(1, "This field is required.");
export const identifier = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,100}$/, "Invalid record identifier.");
const date = z.iso.date();
const imagePath = /^\/(?:art\/[a-z0-9-]+\.webp|api\/media\/[a-f\d-]{36})$/;
const uploadPath = /^\/api\/media\/[a-f\d-]{36}$/;
const videoLink =
  /^https:\/\/(?:(?:www\.)?youtube\.com\/watch\?v=[\w-]{11}|youtu\.be\/[\w-]{11}|vimeo\.com\/\d+)$/;
const image = str(500).refine(
  (v) => !v || imagePath.test(v),
  "Select an uploaded image or an existing illustration.",
);
const video = str(500).refine(
  (v) => !v || uploadPath.test(v) || videoLink.test(v),
  "Upload a video or enter a YouTube or Vimeo video URL.",
);
const resource = str(500).refine(
  (v) => uploadPath.test(v) || v === "/resources/neighbour-discussion.txt",
  "Choose a downloadable resource.",
);
const base = {
  title: required(160),
  status,
  sample: z.boolean().default(false),
};
const media = { image: image.default(""), imageAlt: str(240).default("") };
const lines = z.array(required(600)).max(30);
function alt(v, ctx) {
  if (v.image && !v.imageAlt)
    ctx.addIssue({
      code: "custom",
      path: ["imageAlt"],
      message: "Describe the image for readers using assistive technology.",
    });
}
const lessons = z
  .strictObject({
    ...base,
    date,
    reference: required(),
    theme: required(),
    ageGroup: z.enum(ages),
    intro: required(900),
    body: required(18000),
    points: lines,
    verse: str(1200),
    verseRef: str(),
    questions: lines,
    ...media,
    video: video.default(""),
    resources: z
      .array(z.strictObject({ label: required(), url: resource }))
      .max(20),
  })
  .superRefine(alt);
const events = z
  .strictObject({
    ...base,
    date,
    category: required(100),
    stage: z.enum(["upcoming", "completed"]),
    description: required(8000),
    ...media,
    video: video.default(""),
    gallery: z
      .array(
        z.strictObject({
          url: image.nonoptional().refine(Boolean),
          alt: required(),
        }),
      )
      .max(40),
  })
  .superRefine(alt);
const teachers = z
  .strictObject({
    ...base,
    role: required(120),
    bio: required(3500),
    ageGroup: str(100),
    ...media,
  })
  .superRefine(alt);
const faqs = z.strictObject({
  ...base,
  category: z.enum(categories),
  answer: required(5000),
});
const values = z.array(required(160)).max(16);
const exercise = z.strictObject({
  id: identifier,
  prompt: required(1000),
  options: values,
  left: values,
  answers: values.min(1),
  multiple: z.boolean(),
  hint: str(500),
});
const challenges = z
  .strictObject({
    ...base,
    type: z.enum(activities),
    difficulty: z.enum(["Beginner", "Growing", "Stretch"]),
    lessonId: z.union([identifier, z.literal("")]),
    reference: required(),
    instructions: required(1000),
    successMessage: required(600),
    questions: z.array(exercise).min(1).max(12),
  })
  .superRefine((c, ctx) => {
    const issue = (path, message) =>
      ctx.addIssue({ code: "custom", path, message });
    if (new Set(c.questions.map((q) => q.id)).size !== c.questions.length)
      issue(["questions"], "Question identifiers must be unique.");
    c.questions.forEach((q, i) => {
      const bad = (msg) => issue(["questions", i], msg);
      const unique = (a) => new Set(a).size === a.length;
      if (!unique(q.options)) bad("Answer options must be distinct.");
      if (c.type === "choice" || c.type === "words") {
        if (
          q.options.length < 2 ||
          q.answers.some((a) => !q.options.includes(a))
        )
          bad("Provide at least two choices and select answers from them.");
      }
      if (
        c.type === "choice" &&
        (!unique(q.answers) || (!q.multiple && q.answers.length !== 1))
      )
        bad("Check the single or multiple answer configuration.");
      if (
        c.type === "boolean" &&
        (q.answers.length !== 1 || !["True", "False"].includes(q.answers[0]))
      )
        bad("Select True or False.");
      if (
        ["sequence", "match"].includes(c.type) &&
        (q.answers.length < 2 || !unique(q.answers))
      )
        bad("Provide at least two distinct items.");
      if (
        c.type === "match" &&
        (q.left.length !== q.answers.length || !unique(q.left))
      )
        bad("Each distinct prompt needs one matching answer.");
      if (
        ["words", "blanks"].includes(c.type) &&
        (q.prompt.match(/_{3,}/g) || []).length !== q.answers.length
      )
        bad("Use one ___ gap in the prompt for each missing word.");
    });
  });
export const contentSchemas = { lessons, challenges, events, teachers, faqs };
// A draft can be saved between editing sessions. Publication and review require complete records.
const draftQuestion = z.strictObject({
  id: identifier,
  prompt: str(1000),
  options: z.array(str(160)).max(16),
  left: z.array(str(160)).max(16),
  answers: z.array(str(160)).max(16),
  multiple: z.boolean(),
  hint: str(500),
});
const optionalText = {
  lessons: ["date", "reference", "theme", "intro", "body"],
  challenges: ["reference", "instructions", "successMessage"],
  events: ["date", "category", "description"],
  teachers: ["role", "bio"],
  faqs: ["answer"],
};
const draftSchemas = Object.fromEntries(
  Object.entries(contentSchemas).map(([kind, schema]) => {
    const shape = { ...schema.shape };
    for (const key of optionalText[kind])
      shape[key] = shape[key].or(z.literal(""));
    if (kind === "challenges") shape.questions = z.array(draftQuestion).max(12);
    if (kind === "events")
      shape.gallery = z
        .array(z.strictObject({ url: image, alt: str(240) }))
        .max(40);
    if (kind === "lessons")
      shape.resources = z
        .array(
          z.strictObject({ label: str(), url: resource.or(z.literal("")) }),
        )
        .max(20);
    return [kind, z.strictObject(shape)];
  }),
);
export function parseContent(kind, input) {
  const relaxed = input.status === "draft" || input.status === "archived";
  return (relaxed ? draftSchemas[kind] : contentSchemas[kind]).parse(input);
}
export const settingsSchema = z.strictObject({
  pageCopy: z.partialRecord(z.enum(["home","lessons","challenges","events","about","prayer","questions"]), z.strictObject({title:str(160),intro:str(900)})).optional(),
  schoolName: required(160),
  about: required(5000),
  faith: str(9000),
  announcement: str(450),
  verse: str(1500),
  verseRef: str(),
  featuredLesson: str(100),
  featuredChallenge: str(100),
  featuredEvent: str(100),
});
export const revision = z.number().int().positive();
export const writeBody = z.strictObject({
  record: z.record(z.string(), z.unknown()),
  revision: revision.optional(),
});
export const deleteBody = z.strictObject({ revision });
export const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(12),
  q: str(100).default(""),
  ageGroup: str(60).default(""),
  type: str(60).default(""),
  difficulty: str(60).default(""),
  stage: str(60).default(""),
  category: str(100).default(""),
  status: str(60).default(""),
});
export const attempts = z.strictObject({
  answers: z
    .record(identifier, z.array(str(160)).max(16))
    .refine((a) => Object.keys(a).length <= 12),
});
const submissionId = z.uuidv4().optional();
export const prayerSchema = z
  .strictObject({
    submissionId,
    name: str(80).default(""),
    email: str(254).default(""),
    anonymous: z.boolean().default(false),
    message: required(2500).min(5),
    website: z.literal("").default(""),
  })
  .superRefine((v, ctx) => {
    if (!v.anonymous && v.email && !z.email().safeParse(v.email).success)
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "Enter a valid email or leave it blank.",
      });
  });
export const questionSchema = z.strictObject({
  submissionId,
  name: str(80).default(""),
  category: z.enum(categories),
  message: required(2500).min(5),
  website: z.literal("").default(""),
});
export const moderation = z
  .strictObject({
    message: required(2500),
    category: z.enum(categories),
    answer: str(5000),
    status: z.enum(["pending", "approved", "rejected"]),
    revision,
  })
  .refine((v) => v.status !== "approved" || !!v.answer, {
    path: ["answer"],
    message: "Add an answer before approving.",
  });
export const prayerUpdate = z.strictObject({
  status: z.enum(["pending", "reviewed", "handled"]),
  revision,
});
export const login = z.strictObject({
  username: required(64),
  password: z.string().min(1).max(128),
});
export const account = z.strictObject({
  username: required(64)
    .min(3)
    .regex(
      /^[\p{L}\p{N}_.@-]+$/u,
      "Use letters, numbers, dots, hyphens or underscores.",
    ),
  role: z.enum(["ADMIN", "TEACHER"]),
  active: z.boolean(),
  password: z
    .string()
    .refine(
      (v) => v === "" || (v.length >= 12 && Buffer.byteLength(v) <= 72),
      "Use at least 12 characters and at most 72 bytes.",
    )
    .default(""),
});
