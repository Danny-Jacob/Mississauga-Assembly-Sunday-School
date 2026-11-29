import { useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Lightbulb, Puzzle, Star } from "lucide-react";
import { Back, Sample } from "../../components/Elements";
import { Loading, Problem, Modal, useToast } from "../../components/Feedback";
import { useData } from "../../hooks/useData";
import { useDetailMeta } from "../../app/Metadata";
import { request } from "../../services/api";
import { activityNames, type Challenge } from "../../types";
import { ExerciseInput, initialAnswers } from "./ExerciseInput";
export interface Grade {
  correct: boolean;
  incorrect: string[];
  message: string;
}
export function Player({
  c,
  check,
  onDone,
  preview = false,
}: {
  c: Challenge;
  check: (answers: Record<string, string[]>) => Promise<Grade>;
  onDone?: () => void;
  preview?: boolean;
}) {
  const [answers, setAnswers] = useState<Record<string, string[]>>(() =>
    Object.fromEntries(
      c.questions.map((q) => [q.id, initialAnswers(c.type, q)]),
    ),
  );
  const [feedback, setFeedback] = useState<Grade | null>(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [won, setWon] = useState(false);
  const [problem, setProblem] = useState("");
  const say = useToast();
  async function submit() {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setProblem("");
    try {
      const result = await check(answers);
      setFeedback(result);
      if (result.correct) setWon(true);
      else say(result.message, "info");
    } catch (err) {
      setProblem((err as Error).message);
    } finally {
      setBusy(false);
      lock.current = false;
    }
  }
  return (
    <>
      <div className="eyebrow">
        <Puzzle size={17} />
        {activityNames[c.type]}
      </div>
      <h1>{c.title}</h1>
      <div className="row">
        <span className="tag">{c.difficulty}</span>
        <strong>{c.reference}</strong>
      </div>
      <Sample on={c.sample} />
      <p className="intro">{c.instructions}</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <fieldset disabled={busy}>
          {c.questions.map((q, i) => (
            <div
              key={q.id}
              className={
                "exercise " +
                (feedback?.incorrect.includes(q.id) ? "needs-work" : "")
              }
            >
              <fieldset>
                <legend>
                  <span>Question {i + 1}</span>
                  {q.prompt}
                </legend>
                <ExerciseInput
                  type={c.type}
                  q={q}
                  value={answers[q.id]}
                  change={(v) => {
                    setAnswers((a) => ({ ...a, [q.id]: v }));
                    setFeedback(null);
                  }}
                />
                {q.hint && (
                  <details className="hint-toggle">
                    <summary>
                      <Lightbulb size={16} /> Show hint
                    </summary>
                    <p>{q.hint}</p>
                  </details>
                )}
                {feedback?.incorrect.includes(q.id) && (
                  <p className="field-error">Give this one another try.</p>
                )}
              </fieldset>
            </div>
          ))}
          {problem && (
            <p className="field-error" role="alert">
              {problem}
            </p>
          )}
          <button className="btn" disabled={busy}>
            {busy ? "Checking…" : "Check my answers"}
          </button>
        </fieldset>
      </form>
      {won && (
        <Modal title="You did it!" onClose={() => setWon(false)}>
          <Star className="success-star" size={46} />
          <p>{feedback?.message}</p>
          <div className="actions">
            {preview ? (
              <button className="btn" onClick={onDone}>
                Return to builder
              </button>
            ) : (
              <>
                <Link className="btn" to="/challenges">
                  Try another challenge
                </Link>
                {c.lessonId && (
                  <Link className="btn quiet" to={"/lessons/" + c.lessonId}>
                    Return to lesson
                  </Link>
                )}
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
export default function Play() {
  const { id } = useParams();
  const { data, loading, error, reload } = useData<Challenge>(
    "/public/challenges/" + id,
  );
  useDetailMeta(data?.title, data?.instructions);
  return (
    <div className="wrap narrow pad play">
      <Back to="/challenges">Memory challenges</Back>
      {loading ? (
        <Loading />
      ) : error ? (
        <Problem error={error} retry={reload} />
      ) : (
        data && (
          <Player
            key={data.id}
            c={data}
            check={(answers) =>
              request("/public/challenges/" + id + "/attempt", "POST", {
                answers,
              })
            }
          />
        )
      )}
    </div>
  );
}
