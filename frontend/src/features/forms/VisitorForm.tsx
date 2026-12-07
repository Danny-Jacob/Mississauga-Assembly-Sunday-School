import { useRef, useState, useId } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, LockKeyhole } from "lucide-react";
import { useToast } from "../../components/Feedback";
import { ApiError, request } from "../../services/api";
import { categories } from "../../types";
const base = z.object({
  name: z.string().trim().max(80),
  email: z.string().trim().max(254),
  anonymous: z.boolean(),
  category: z.string(),
  message: z
    .string()
    .trim()
    .min(5, "Please write at least 5 characters.")
    .max(2500, "Please use 2,500 characters or fewer."),
  website: z.string().max(0),
});
export const visitorSchema = (prayer: boolean) =>
  base.superRefine((v, ctx) => {
    if (
      prayer &&
      !v.anonymous &&
      v.email &&
      !z.email().safeParse(v.email).success
    )
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "Enter a valid email address or leave it blank.",
      });
    if (!prayer && !categories.includes(v.category))
      ctx.addIssue({
        code: "custom",
        path: ["category"],
        message: "Choose a question category.",
      });
  });
type Values = z.infer<typeof base>;
export default function VisitorForm({ prayer = false }: { prayer?: boolean }) {
  const id = useId();
  const say = useToast();
  const [done, setDone] = useState(false);
  const [problem, setProblem] = useState("");
  const [consent, setConsent] = useState(false);
  const lock = useRef(false);
  const retry = useRef<{ payload: string; submissionId: string } | null>(null);
  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Values>({
    resolver: zodResolver(visitorSchema(prayer)),
    defaultValues: {
      name: "",
      email: "",
      anonymous: false,
      category: categories[0],
      message: "",
      website: "",
    },
  });
  const anonymous = watch("anonymous");
  const confirm = prayer
    ? "Your prayer request has been received."
    : "Your question has been sent for review.";
  async function submit(v: Values) {
    if (lock.current) return;
    if (!consent) {
      setProblem("Please agree to the privacy notice before sending.");
      return;
    }
    lock.current = true;
    setProblem("");
    try {
      const body = prayer
        ? {
            name: v.anonymous ? "" : v.name,
            email: v.anonymous ? "" : v.email,
            anonymous: v.anonymous,
            message: v.message,
            website: v.website,
          }
        : {
            name: v.name,
            category: v.category,
            message: v.message,
            website: v.website,
          };
      const payload = JSON.stringify(body);
      if (retry.current?.payload !== payload)
        retry.current = { payload, submissionId: crypto.randomUUID() };
      await request(prayer ? "/public/prayers" : "/public/questions", "POST", {
        ...body,
        submissionId: retry.current.submissionId,
      });
      retry.current = null;
      reset();
      setConsent(false);
      setDone(true);
      say(confirm);
    } catch (e) {
      const err = e as ApiError;
      Object.entries(err.fields || {}).forEach(([k, msg]) =>
        setError(k as keyof Values, { message: msg }),
      );
      setProblem(err.message);
      say(err.message, "error");
    } finally {
      lock.current = false;
    }
  }
  if (done)
    return (
      <div className="form-card success-panel" role="status">
        <CheckCircle2 size={38} />
        <h2>{confirm}</h2>
        <p>
          {prayer
            ? "Only the authorized prayer team can read your request."
            : "A staff member will read your question before any answer appears on this site."}
        </p>
        <button className="btn quiet" onClick={() => setDone(false)}>
          {prayer ? "Share another request" : "Ask another question"}
        </button>
      </div>
    );
  return (
    <form className="form-card" noValidate onSubmit={handleSubmit(submit)}>
      <h2>{prayer ? "Share a prayer request" : "Ask a question"}</h2>
      <p className="form-lead">
        {prayer
          ? "Write as much or as little as you feel comfortable sharing."
          : "Questions go privately to the moderation team first."}
      </p>
      <fieldset disabled={isSubmitting}>
        {prayer && (
          <label className="check">
            <input type="checkbox" {...register("anonymous")} />
            Submit anonymously
          </label>
        )}
        {(!prayer || !anonymous) && (
          <label className="field">
            Name (optional)
            <input
              {...register("name")}
              maxLength={80}
              autoComplete="off"
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <span className="field-error">{errors.name.message}</span>
            )}
          </label>
        )}
        {prayer && !anonymous && (
          <label className="field">
            Email (optional)
            <input
              type="email"
              {...register("email")}
              autoComplete="off"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? id + "-email" : undefined}
            />
            {errors.email && (
              <span id={id + "-email"} className="field-error">
                {errors.email.message}
              </span>
            )}
          </label>
        )}
        {!prayer && (
          <label className="field">
            Question category
            <select {...register("category")}>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span id={id + "-message-label"}>
            {prayer ? "Prayer request" : "Your question"}
          </span>
          <textarea
            aria-labelledby={id + "-message-label"}
            rows={5}
            maxLength={2500}
            required
            {...register("message")}
            aria-invalid={!!errors.message}
            aria-describedby={id + "-message"}
          />
          <small
            id={id + "-message"}
            className={errors.message ? "field-error" : ""}
          >
            {errors.message?.message ||
              "Please leave out addresses and other identifying details."}
          </small>
        </label>
        <label className="trap" aria-hidden="true">
          Website
          <input {...register("website")} tabIndex={-1} autoComplete="off" />
        </label>
        <p className="hint">
          {prayer
            ? "Authorized administrators will receive your private request and may use your email to follow up."
            : "Administrators review questions and may publish edited wording and an answer. Your submitted name is not published."}{" "}
          If you are under 13, ask a parent or guardian to review and submit this with you. Read our{" "}
          <a href="/privacy" target="_blank" rel="noopener noreferrer">privacy policy</a>.
        </p>
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          I agree to this use of my submission.
        </label>
        {problem && (
          <p className="field-error" role="alert">
            {problem}
          </p>
        )}
        <button className="btn" disabled={isSubmitting}>
          {prayer && <LockKeyhole size={16} />}{" "}
          {isSubmitting
            ? "Sending…"
            : prayer
              ? "Send private request"
              : "Send for review"}
        </button>
      </fieldset>
    </form>
  );
}
