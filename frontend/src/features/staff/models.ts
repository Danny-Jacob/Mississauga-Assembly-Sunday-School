import {
  categories,
  type Activity,
  type Editorial,
  type Exercise,
  type Kind,
  type Picture,
  type Resource,
} from "../../types";
export type Value =
  string | boolean | string[] | Exercise[] | Picture[] | Resource[];
export type Draft = Record<string, Value>;
export const newExercise = (): Exercise => ({
  id: "q-" + crypto.randomUUID(),
  prompt: "",
  options: [],
  answers: [],
  left: [],
  multiple: false,
  hint: "",
});
export function blank(kind: Kind): Draft {
  const base = { title: "", status: "draft" as Editorial, sample: false };
  const media = { image: "", imageAlt: "" };
  switch (kind) {
    case "lessons":
      return {
        ...base,
        date: new Date().toISOString().slice(0, 10),
        reference: "",
        theme: "",
        ageGroup: "All ages",
        intro: "",
        body: "",
        points: [],
        verse: "",
        verseRef: "",
        questions: [],
        ...media,
        video: "",
        resources: [],
      };
    case "events":
      return {
        ...base,
        date: new Date().toISOString().slice(0, 10),
        category: "Family gathering",
        stage: "upcoming",
        description: "",
        ...media,
        gallery: [],
        video: "",
      };
    case "teachers":
      return { ...base, role: "", bio: "", ageGroup: "", ...media };
    case "faqs":
      return { ...base, category: categories[0], answer: "" };
    case "challenges":
      return {
        ...base,
        type: "blanks" as Activity,
        difficulty: "Beginner",
        lessonId: "",
        reference: "",
        instructions: "",
        successMessage: "Well done! You remembered the passage.",
        questions: [newExercise()],
      };
  }
}
export function fromRecord(
  kind: Kind,
  record?: Record<string, unknown>,
): Draft {
  const fields = blank(kind);
  if (record)
    for (const key of Object.keys(fields))
      if (record[key] !== undefined) fields[key] = record[key] as Value;
  return fields;
}
export const cleanLines = (value: string) =>
  value
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
