import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye } from "lucide-react";
import {
  Field,
  StaffHead,
  Errors,
  useMutation,
  baseFor,
  singular,
  Cancel,
} from "./common";
import { TeachingFields, LessonActivities } from "./TeachingFields";
import ChallengeBuilder from "./ChallengeBuilder";
import { fromRecord, type Draft, type Value } from "./models";
import { Loading, Problem, Modal } from "../../components/Feedback";
import { useData } from "../../hooks/useData";
import { request, ApiError } from "../../services/api";
import { Player, type Grade } from "../challenges/Play";
import type { Kind, Account, Meta, Challenge } from "../../types";
type Row = Record<string, unknown> & Meta;
function ContentForm({
  kind,
  source,
  copy,
  user,
  reset,
}: {
  kind: Kind;
  source?: Row;
  copy: boolean;
  user: Account;
  reset: () => void;
}) {
  const [params] = useSearchParams();
  const make = () => {
    const f = fromRecord(kind, source);
    if (copy) {
      f.title = String(f.title) + " (draft)";
      f.status = "draft";
    }
    if (!source && kind === "challenges" && params.get("lesson"))
      f.lessonId = params.get("lesson")!;
    return f;
  };
  const [form, setForm] = useState<Draft>(make),
    [uploading, setUploading] = useState(0),
    [preview, setPreview] = useState<Challenge | null>(null),
    [previewBusy, setPreviewBusy] = useState(false),
    [previewError, setPreviewError] = useState<ApiError | null>(null);
  const op = useMutation(),
    nav = useNavigate();
  const base = baseFor(user.role),
    back = base + "/" + kind;
  const editing = !!source && !copy;
  function set(k: string, v: Value) {
    setForm((prev) => ({ ...prev, [k]: v }));
  }
  const statuses =
    user.role === "ADMIN"
      ? ["draft", "review", "published", "archived"]
      : ["draft", "review"];
  const busy = op.busy || uploading > 0 || previewBusy;
  async function showPreview() {
    setPreviewBusy(true);
    setPreviewError(null);
    try {
      setPreview(
        await request<Challenge>("/staff/challenge-preview", "POST", {
          record: form,
        }),
      );
    } catch (e) {
      setPreviewError(e as ApiError);
    } finally {
      setPreviewBusy(false);
    }
  }
  return (
    <>
      <StaffHead
        eyebrow="Content editor"
        title={(editing ? "Edit " : "Create ") + singular[kind]}
      />
      {copy && (
        <p className="info-box">
          You’re preparing a separate draft. The published version stays
          available while the administrator reviews your work.
        </p>
      )}
      <form
        className="panel editing"
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          void op.run(
            () =>
              request(
                "/staff/content/" + kind + (editing ? "/" + source!.id : ""),
                editing ? "PUT" : "POST",
                {
                  record: form,
                  ...(editing ? { revision: source!.revision } : {}),
                },
              ),
            form.status === "review"
              ? "Submitted for administrator review."
              : form.status === "published"
                ? "Content published."
                : "Content saved.",
            () => nav(back),
          );
        }}
      >
        <fieldset disabled={busy}>
          <Field
            label={
              kind === "teachers"
                ? "Teacher name"
                : kind === "faqs"
                  ? "Question"
                  : "Title"
            }
            value={String(form.title)}
            onChange={(v) => set("title", v)}
            required
            error={op.error?.fields.title}
          />
          {kind === "challenges" ? (
            <ChallengeBuilder form={form} set={set} />
          ) : (
            <TeachingFields
              kind={kind}
              form={form}
              set={set}
              uploads={(d) => setUploading((n) => n + d)}
            />
          )}
          <h2 className="editor-section-title">Publication</h2>
          <Field
            label="Editorial status"
            value={String(form.status)}
            options={statuses.map((s) => ({
              value: s,
              label:
                s === "review"
                  ? "Submit for review"
                  : s.charAt(0).toUpperCase() + s.slice(1),
            }))}
            onChange={(v) => set("status", v)}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={Boolean(form.sample)}
              onChange={(e) => set("sample", e.target.checked)}
            />
            Label as sample content
          </label>
          <Errors error={op.error || previewError} />
          {op.error?.status === 409 && editing && (
            <button type="button" className="text-btn" onClick={reset}>
              Reload saved version
            </button>
          )}
          <div className="actions">
            <button className="btn" disabled={busy}>
              {op.busy
                ? "Saving…"
                : uploading
                  ? "Uploading…"
                  : form.status === "review"
                    ? "Submit for review"
                    : form.status === "published"
                      ? "Save & publish"
                      : "Save changes"}
            </button>
            {kind === "challenges" && (
              <button
                type="button"
                className="btn quiet"
                disabled={busy}
                onClick={() => void showPreview()}
              >
                <Eye size={17} />
                {previewBusy ? "Opening…" : "Preview challenge"}
              </button>
            )}
            <Cancel to={back} />
          </div>
        </fieldset>
      </form>
      {kind === "lessons" &&
        editing &&
        (user.role === "ADMIN" ? (
          <LessonActivities id={source!.id} base={base} />
        ) : (
          <p>
            <Link
              className="link"
              to={base + "/challenges/new?lesson=" + source!.id}
            >
              Create a challenge for this lesson
            </Link>
          </p>
        ))}
      {preview && (
        <Modal title="Challenge preview" onClose={() => setPreview(null)}>
          <div className="play preview">
            <Player
              c={preview}
              preview
              check={(answers) =>
                request<Grade>("/staff/challenge-preview/check", "POST", {
                  record: form,
                  answers,
                })
              }
              onDone={() => setPreview(null)}
            />
          </div>
        </Modal>
      )}
    </>
  );
}
export default function Editor({
  kind,
  id,
  copy,
  user,
}: {
  kind: Kind;
  id: string;
  copy: boolean;
  user: Account;
}) {
  const isNew = id === "new";
  const { data, error, loading, reload } = useData<Row>(
    isNew ? null : "/staff/content/" + kind + "/" + id,
  );
  const [generation, setGeneration] = useState(0);
  useEffect(() => setGeneration(0), [id]);
  if (loading) return <Loading />;
  if (error) return <Problem error={error} retry={reload} />;
  if (!isNew && !data) return null;
  const duplicate =
    copy ||
    !!(
      user.role === "TEACHER" &&
      data &&
      (data.ownerId !== user.id || !["draft", "review"].includes(data.status!))
    );
  return (
    <ContentForm
      key={(data?.revision || 0) + "-" + generation}
      kind={kind}
      source={data}
      copy={duplicate}
      user={user}
      reset={() => {
        setGeneration((n) => n + 1);
        reload();
      }}
    />
  );
}
