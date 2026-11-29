import { randomInt } from "node:crypto";
function scramble(values) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const compare = (a, b) =>
  a.length === b.length && a.every((v, i) => v === b[i]);
export function publicExercise(type, q) {
  let options = q.options;
  if (type === "sequence" || type === "match") {
    options = scramble(q.answers);
    if (compare(options, q.answers) && options.length > 1)
      options.push(options.shift());
  }
  if (type === "boolean") options = ["True", "False"];
  if (type === "blanks") options = [];
  return {
    id: q.id,
    prompt: q.prompt,
    options,
    left: type === "match" ? q.left : [],
    slots: ["blanks", "words"].includes(type) ? q.answers.length : undefined,
    hint: q.hint,
    multiple: type === "choice" && q.multiple,
  };
}
function normalize(s) {
  return s
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/[.,!?:;“”"’']/g, "")
    .replace(/\s+/g, " ");
}
export function grade(c, submitted) {
  const incorrect = c.questions
    .filter((q) => {
      let actual = submitted[q.id] || [];
      let expected = q.answers;
      if (c.type === "blanks") {
        actual = actual.map(normalize);
        expected = expected.map(normalize);
      }
      if (c.type === "choice") {
        actual = [...actual].sort();
        expected = [...expected].sort();
      }
      return !compare(actual, expected);
    })
    .map((q) => q.id);
  return {
    correct: !incorrect.length,
    incorrect,
    message: incorrect.length
      ? "Take another look at the marked questions and try again."
      : c.successMessage,
  };
}
