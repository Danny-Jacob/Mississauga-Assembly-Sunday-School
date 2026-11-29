import { useState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { Field } from "./common";
import {
  activityNames,
  difficulties,
  type Activity,
  type Exercise,
  type Meta,
  type PageData,
} from "../../types";
import { newExercise, type Draft, type Value } from "./models";
import { useData } from "../../hooks/useData";
import { Problem } from "../../components/Feedback";
function Items({
  label,
  values,
  onChange,
  reorder = false,
}: {
  label: string;
  values: string[];
  onChange: (a: string[]) => void;
  reorder?: boolean;
}) {
  function move(i: number, j: number) {
    const a = [...values];
    [a[i], a[j]] = [a[j], a[i]];
    onChange(a);
  }
  return (
    <div className="item-builder">
      <strong>{label}</strong>
      {values.map((s, i) => (
        <div className="builder-row" key={i}>
          <input
            aria-label={label + " " + (i + 1)}
            value={s}
            onChange={(e) =>
              onChange(values.map((x, j) => (j === i ? e.target.value : x)))
            }
          />
          {reorder && (
            <>
              <button
                type="button"
                className="icon-btn"
                aria-label={"Move item " + (i + 1) + " up"}
                disabled={i === 0}
                onClick={() => move(i, i - 1)}
              >
                <ArrowUp size={16} />
              </button>
              <button
                type="button"
                className="icon-btn"
                aria-label={"Move item " + (i + 1) + " down"}
                disabled={i === values.length - 1}
                onClick={() => move(i, i + 1)}
              >
                <ArrowDown size={16} />
              </button>
            </>
          )}
          <button
            type="button"
            className="text-btn"
            onClick={() => onChange(values.filter((_, j) => j !== i))}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        className="text-btn"
        type="button"
        onClick={() => onChange([...values, ""])}
      >
        <Plus size={15} />
        Add item
      </button>
    </div>
  );
}
function Question({
  q,
  type,
  change,
}: {
  q: Exercise;
  type: Activity;
  change: (q: Exercise) => void;
}) {
  const patch = (v: Partial<Exercise>) => change({ ...q, ...v });
  const a = q.answers || [];
  return (
    <>
      <Field
        label="Question or verse"
        value={q.prompt}
        onChange={(prompt) => patch({ prompt })}
        area
        help={
          ["blanks", "words"].includes(type)
            ? "Use ___ for each missing word."
            : undefined
        }
      />
      {type === "blanks" && (
        <Items
          label="Missing words in order"
          values={a}
          onChange={(answers) => patch({ answers })}
          reorder
        />
      )}
      {type === "sequence" && (
        <Items
          label="Items in the correct order"
          values={a}
          onChange={(answers) => patch({ answers })}
          reorder
        />
      )}
      {type === "match" && (
        <div className="item-builder">
          <strong>Matching pairs</strong>
          {q.left.map((left, i) => (
            <div className="builder-row" key={i}>
              <input
                aria-label={"Left item " + (i + 1)}
                value={left}
                onChange={(e) =>
                  patch({
                    left: q.left.map((s, j) => (j === i ? e.target.value : s)),
                  })
                }
              />
              <input
                aria-label={"Right match " + (i + 1)}
                value={a[i] || ""}
                onChange={(e) =>
                  patch({
                    answers: a.map((s, j) => (j === i ? e.target.value : s)),
                  })
                }
              />
              <button
                type="button"
                className="text-btn"
                onClick={() =>
                  patch({
                    left: q.left.filter((_, j) => i !== j),
                    answers: a.filter((_, j) => i !== j),
                  })
                }
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            className="text-btn"
            onClick={() =>
              patch({ left: [...q.left, ""], answers: [...a, ""] })
            }
          >
            Add pair
          </button>
        </div>
      )}
      {(type === "choice" || type === "words") && (
        <>
          <Items
            label="Available choices"
            values={q.options}
            onChange={(options) =>
              patch({ options, answers: a.filter((s) => options.includes(s)) })
            }
          />
          {type === "choice" ? (
            <>
              <label className="check">
                <input
                  type="checkbox"
                  checked={q.multiple}
                  onChange={(e) =>
                    patch({
                      multiple: e.target.checked,
                      answers: e.target.checked ? a : a.slice(0, 1),
                    })
                  }
                />
                Allow multiple correct choices
              </label>
              <strong>Correct choices</strong>
              {q.options.filter(Boolean).map((o, i) => (
                <label className="check" key={i}>
                  <input
                    type={q.multiple ? "checkbox" : "radio"}
                    name={q.id + "-correct"}
                    checked={a.includes(o)}
                    onChange={() =>
                      patch({
                        answers: q.multiple
                          ? a.includes(o)
                            ? a.filter((s) => s !== o)
                            : [...a, o]
                          : [o],
                      })
                    }
                  />
                  {o}
                </label>
              ))}
            </>
          ) : (
            <Items
              label="Correct words in verse order"
              values={a}
              onChange={(answers) => patch({ answers })}
              reorder
            />
          )}
        </>
      )}
      {type === "boolean" && (
        <Field
          label="Correct answer"
          value={a[0] || ""}
          options={[{ value: "", label: "Choose an answer" }, "True", "False"]}
          onChange={(v) => patch({ answers: v ? [v] : [] })}
        />
      )}
      <Field
        label="Hint (optional)"
        value={q.hint}
        onChange={(hint) => patch({ hint })}
      />
    </>
  );
}
export default function ChallengeBuilder({
  form,
  set,
}: {
  form: Draft;
  set: (key: string, v: Value) => void;
}) {
  const type = form.type as Activity,
    questions = form.questions as Exercise[];
  const [lessonPage, setLessonPage] = useState(1);
  const lessons = useData<PageData<Meta>>(
    "/staff/content/lessons?limit=100&page=" + lessonPage,
  );
  const selected = String(form.lessonId || "");
  const opts = (lessons.data?.items || []).map((l) => ({
    value: l.id,
    label: l.title,
  }));
  if (selected && !opts.some((o) => o.value === selected))
    opts.unshift({ value: selected, label: selected });
  return (
    <>
      <div className="form-grid">
        <Field
          label="Challenge type"
          value={type}
          options={Object.entries(activityNames).map(([value, label]) => ({
            value,
            label,
          }))}
          onChange={(v) => set("type", v)}
        />
        <Field
          label="Difficulty"
          value={String(form.difficulty)}
          options={difficulties}
          onChange={(v) => set("difficulty", v)}
        />
      </div>
      <Field
        label="Associated lesson"
        value={selected}
        options={[{ value: "", label: "Standalone challenge" }, ...opts]}
        onChange={(v) => set("lessonId", v)}
      />
      {lessons.error && (
        <Problem error={lessons.error} retry={lessons.reload} />
      )}{" "}
      {(lessons.data?.pages || 0) > 1 && (
        <div className="row">
          <button
            type="button"
            disabled={lessonPage === 1}
            onClick={() => setLessonPage((p) => p - 1)}
          >
            Earlier lessons
          </button>
          <button
            type="button"
            disabled={lessonPage >= lessons.data!.pages}
            onClick={() => setLessonPage((p) => p + 1)}
          >
            More lessons
          </button>
        </div>
      )}
      <Field
        label="Bible reference"
        value={String(form.reference)}
        onChange={(v) => set("reference", v)}
      />
      <Field
        label="Instructions"
        value={String(form.instructions)}
        onChange={(v) => set("instructions", v)}
        area
      />
      {questions.map((q, i) => (
        <fieldset className="builder-question" key={q.id}>
          <legend>Question {i + 1}</legend>
          <Question
            q={q}
            type={type}
            change={(next) =>
              set(
                "questions",
                questions.map((old, j) => (j === i ? next : old)),
              )
            }
          />
          {questions.length > 1 && (
            <button
              type="button"
              className="text-btn delete"
              onClick={() =>
                set(
                  "questions",
                  questions.filter((_, j) => i !== j),
                )
              }
            >
              Remove question
            </button>
          )}
        </fieldset>
      ))}
      <button
        type="button"
        className="btn quiet small"
        onClick={() => set("questions", [...questions, newExercise()])}
      >
        Add question
      </button>
      <Field
        label="Completion message"
        value={String(form.successMessage)}
        onChange={(v) => set("successMessage", v)}
      />
    </>
  );
}
