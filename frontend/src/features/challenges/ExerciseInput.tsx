import { ArrowDown, ArrowUp } from "lucide-react";
import type { Activity, Exercise } from "../../types";
export function initialAnswers(type: Activity, q: Exercise) {
  if (type === "sequence") return [...q.options];
  if (type === "match") return q.left.map(() => "");
  if (type === "blanks") return Array.from({ length: q.slots || 1 }, () => "");
  return [];
}
export function ExerciseInput({
  type,
  q,
  value,
  change,
}: {
  type: Activity;
  q: Exercise;
  value: string[];
  change: (v: string[]) => void;
}) {
  function at(i: number, s: string) {
    const copy = [...value];
    copy[i] = s;
    change(copy);
  }
  function move(i: number, j: number) {
    const copy = [...value];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    change(copy);
  }
  function choose(s: string) {
    change(
      type === "choice" && q.multiple
        ? value.includes(s)
          ? value.filter((x) => x !== s)
          : [...value, s]
        : [s],
    );
  }
  if (type === "blanks")
    return (
      <div className="blanks">
        {value.map((v, i) => (
          <label className="field" key={i}>
            Missing word {i + 1}
            <input
              value={v}
              onChange={(e) => at(i, e.target.value)}
              autoComplete="off"
              maxLength={160}
            />
          </label>
        ))}
      </div>
    );
  if (type === "match")
    return (
      <div className="pairs">
        {q.left.map((word, i) => (
          <label className="field" key={i}>
            {word}
            <select
              aria-label={word}
              value={value[i] || ""}
              onChange={(e) => at(i, e.target.value)}
            >
              <option value="">Choose a match</option>
              {q.options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
      </div>
    );
  if (type === "sequence")
    return (
      <ol className="sort-list">
        {value.map((v, i) => (
          <li key={v}>
            <span>{v}</span>
            <button
              type="button"
              className="icon-btn"
              disabled={i === 0}
              aria-label={"Move " + v + " up"}
              onClick={() => move(i, i - 1)}
            >
              <ArrowUp size={16} />
            </button>
            <button
              type="button"
              className="icon-btn"
              disabled={i === value.length - 1}
              aria-label={"Move " + v + " down"}
              onClick={() => move(i, i + 1)}
            >
              <ArrowDown size={16} />
            </button>
          </li>
        ))}
      </ol>
    );
  if (type === "words")
    return (
      <>
        <div className="word-slots" aria-label="Your selected words">
          {Array.from({ length: q.slots || 1 }, (_, i) =>
            value[i] ? (
              <button
                key={i}
                type="button"
                className="word"
                aria-label={"Remove word " + value[i]}
                onClick={() => change(value.filter((_, j) => i !== j))}
              >
                {value[i]} ×
              </button>
            ) : (
              <span key={i}>Word {i + 1}</span>
            ),
          )}
        </div>
        <div className="options">
          {q.options.map((o) => (
            <button
              type="button"
              className="choice"
              key={o}
              disabled={value.length >= (q.slots || 1)}
              onClick={() => change([...value, o])}
            >
              {o}
            </button>
          ))}
        </div>
      </>
    );
  return (
    <div className="options">
      {q.options.map((o) => (
        <label className="choice" key={o}>
          <input
            type={type === "choice" && q.multiple ? "checkbox" : "radio"}
            name={q.id}
            checked={value.includes(o)}
            onChange={() => choose(o)}
          />
          {o}
        </label>
      ))}
    </div>
  );
}
