import { useId, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useToast, Modal } from "../../components/Feedback";
import { ApiError, clearData, request } from "../../services/api";
import type { Kind, Role } from "../../types";
export const collections: Record<Kind, string> = {
  lessons: "Lessons",
  challenges: "Challenges",
  events: "Events & galleries",
  teachers: "Teacher profiles",
  faqs: "FAQs",
};
export const singular: Record<Kind, string> = {
  lessons: "lesson",
  challenges: "challenge",
  events: "event",
  teachers: "teacher profile",
  faqs: "FAQ",
};
export const baseFor = (role: Role) =>
  role === "ADMIN" ? "/admin" : "/teacher";
export function Field({
  label,
  value,
  onChange,
  options,
  area = false,
  type = "text",
  help,
  error,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options?: (string | { value: string; label: string })[];
  area?: boolean;
  type?: string;
  help?: string;
  error?: string;
  required?: boolean;
}) {
  const id = useId();
  const attrs = {
    id,
    value,
    required,
    "aria-labelledby": id + "-label",
    "aria-invalid": !!error,
    "aria-describedby": help || error ? id + "-help" : undefined,
    onChange: (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => onChange(e.target.value),
  };
  return (
    <label className="field" htmlFor={id}>
      <span id={id + "-label"}>{label}</span>
      {options ? (
        <select {...attrs}>
          {options.map((x) =>
            typeof x === "string" ? (
              <option key={x}>{x}</option>
            ) : (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ),
          )}
        </select>
      ) : area ? (
        <textarea {...attrs} rows={4} />
      ) : (
        <input
          {...attrs}
          type={type}
          autoComplete={type === "password" ? "new-password" : "off"}
        />
      )}
      {(error || help) && (
        <small id={id + "-help"} className={error ? "field-error" : ""}>
          {error || help}
        </small>
      )}
    </label>
  );
}
export function StaffHead({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="section-heading staff-head">
      <div>
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
      </div>
      {children}
    </div>
  );
}
export function useMutation() {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState<ApiError | null>(null);
  const lock = useRef(false);
  const say = useToast();
  async function run<T>(
    fn: () => Promise<T>,
    success: string,
    after?: (v: T) => void,
  ) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await fn();
      clearData();
      say(success);
      after?.(result);
    } catch (e) {
      const err = e as ApiError;
      setError(err);
      say(err.message, "error");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run, reset: () => setError(null) };
}
export function Errors({ error }: { error: ApiError | null }) {
  if (!error) return null;
  const details = Object.entries(error.fields || {});
  return (
    <div className="problem" role="alert">
      <div>
        <strong>{error.message}</strong>
        {details.length > 0 && (
          <ul>
            {details.map(([k, v]) => (
              <li key={k}>
                {k} — {v}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
export function RemoveDialog({
  title,
  path,
  revision,
  onClose,
  onRemoved,
}: {
  title: string;
  path: string;
  revision: number;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const op = useMutation();
  return (
    <Modal
      title="Delete this record?"
      onClose={() => {
        if (!op.busy) onClose();
      }}
    >
      <p>“{title}” will be permanently removed from this running server.</p>
      <Errors error={op.error} />
      <div className="actions">
        <button
          className="btn danger"
          disabled={op.busy}
          onClick={() =>
            void op.run(
              () => request(path, "DELETE", { revision }),
              "Record deleted.",
              onRemoved,
            )
          }
        >
          {op.busy ? "Deleting…" : "Delete record"}
        </button>
        <button className="btn quiet" disabled={op.busy} onClick={onClose}>
          Keep record
        </button>
      </div>
    </Modal>
  );
}
export function Cancel({ to }: { to: string }) {
  return (
    <Link className="btn quiet" to={to}>
      Cancel
    </Link>
  );
}
