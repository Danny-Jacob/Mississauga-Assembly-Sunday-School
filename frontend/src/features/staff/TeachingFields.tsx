import { useState } from "react";
import { Link } from "react-router-dom";
import { Field, Errors, useMutation } from "./common";
import UploadField from "./UploadField";
import { cleanLines, type Draft, type Value } from "./models";
import {
  ageGroups,
  categories,
  type Kind,
  type Picture,
  type Resource,
  type Meta,
} from "../../types";
import { useData } from "../../hooks/useData";
import { request } from "../../services/api";
import { Problem } from "../../components/Feedback";
export function LineField({
  label,
  values,
  onChange,
}: {
  label: string;
  values: string[];
  onChange: (v: string[]) => void;
}) {
  const [text, setText] = useState(values.join("\n"));
  return (
    <Field
      label={label}
      value={text}
      area
      help="One item per line."
      onChange={(v) => {
        setText(v);
        onChange(cleanLines(v));
      }}
    />
  );
}
export function TeachingFields({
  kind,
  form,
  set,
  uploads,
}: {
  kind: Kind;
  form: Draft;
  set: (k: string, v: Value) => void;
  uploads: (n: number) => void;
}) {
  const field = (
    key: string,
    label: string,
    area = false,
    options?: string[],
    type = "text",
  ) => (
    <Field
      key={key}
      label={label}
      value={String(form[key] ?? "")}
      area={area}
      type={type}
      options={options}
      onChange={(v) => set(key, v)}
    />
  );
  const images = (form.gallery || []) as Picture[],
    resources = (form.resources || []) as Resource[];
  const purpose =
    kind === "lessons" ? "lesson" : kind === "events" ? "event" : "teacher";
  return (
    <>
      {kind === "lessons" && (
        <>
          <div className="form-grid">
            {field("date", "Lesson date", false, undefined, "date")}
            {field("ageGroup", "Age group", false, ageGroups)}
          </div>
          {field("reference", "Bible passage")}
          {field("theme", "Main theme")}
          {field("intro", "Introduction", true)}
          {field("body", "Full lesson or summary", true)}
          <LineField
            label="Key learning points"
            values={form.points as string[]}
            onChange={(v) => set("points", v)}
          />
          {field("verse", "Memory verse", true)}
          {field("verseRef", "Memory verse reference and translation")}
          <LineField
            label="Discussion questions"
            values={form.questions as string[]}
            onChange={(v) => set("questions", v)}
          />
        </>
      )}
      {kind === "events" && (
        <>
          <div className="form-grid">
            {field("date", "Event date", false, undefined, "date")}
            {field("stage", "Calendar status", false, [
              "upcoming",
              "completed",
            ])}
          </div>
          {field("category", "Event category")}
          {field("description", "Description", true)}
        </>
      )}
      {kind === "teachers" && (
        <>
          {field("role", "Teaching role")}
          {field("ageGroup", "Teaching area or age group")}
          {field("bio", "Short biography", true)}
        </>
      )}
      {kind === "faqs" && (
        <>
          {field("category", "Category", false, categories)}
          {field("answer", "Answer", true)}
        </>
      )}
      {kind !== "faqs" && (
        <>
          <h2 className="editor-section-title">Images &amp; resources</h2>
          <UploadField
            label={kind === "teachers" ? "Profile photograph" : "Cover image"}
            purpose={purpose + "-image"}
            value={String(form.image)}
            onChange={(v) => set("image", v)}
            busyChange={uploads}
          />
          {field("imageAlt", "Image description")}
        </>
      )}
      {(kind === "lessons" || kind === "events") && (
        <>
          <UploadField
            label="Upload video"
            purpose={purpose + "-video"}
            value={
              String(form.video).startsWith("/api/") ? String(form.video) : ""
            }
            onChange={(v) => set("video", v)}
            busyChange={uploads}
          />
          <Field
            label="Video URL or uploaded path"
            value={String(form.video)}
            help="An uploaded video, a standard YouTube watch link, or a Vimeo video link."
            onChange={(v) => set("video", v)}
          />
        </>
      )}
      {kind === "events" && (
        <div>
          <h3>Event gallery</h3>
          {images.map((img, i) => (
            <div className="builder-question" key={i}>
              <UploadField
                label={"Gallery image " + (i + 1)}
                purpose="event-image"
                value={img.url}
                onChange={(url) =>
                  set(
                    "gallery",
                    images.map((x, j) => (j === i ? { ...x, url } : x)),
                  )
                }
                busyChange={uploads}
              />
              <Field
                label="Photograph description"
                value={img.alt}
                onChange={(alt) =>
                  set(
                    "gallery",
                    images.map((x, j) => (j === i ? { ...x, alt } : x)),
                  )
                }
              />
              <button
                type="button"
                className="text-btn delete"
                onClick={() =>
                  set(
                    "gallery",
                    images.filter((_, j) => j !== i),
                  )
                }
              >
                Remove photograph
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn quiet small"
            onClick={() => set("gallery", [...images, { url: "", alt: "" }])}
          >
            Add gallery photograph
          </button>
        </div>
      )}
      {kind === "lessons" && (
        <div>
          <h3>Downloadable resources</h3>
          {resources.map((r, i) => (
            <div className="builder-question" key={i}>
              <Field
                label="Download label"
                value={r.label}
                onChange={(label) =>
                  set(
                    "resources",
                    resources.map((x, j) => (j === i ? { ...x, label } : x)),
                  )
                }
              />
              <UploadField
                label="Resource file"
                purpose="lesson-resource"
                value={r.url}
                onChange={(url) =>
                  set(
                    "resources",
                    resources.map((x, j) => (j === i ? { ...x, url } : x)),
                  )
                }
                busyChange={uploads}
              />
              <button
                type="button"
                className="text-btn delete"
                onClick={() =>
                  set(
                    "resources",
                    resources.filter((_, j) => j !== i),
                  )
                }
              >
                Remove resource
              </button>
            </div>
          ))}
          <button
            type="button"
            className="btn quiet small"
            onClick={() =>
              set("resources", [...resources, { label: "", url: "" }])
            }
          >
            Add resource
          </button>
        </div>
      )}
    </>
  );
}
type Option = Meta & { lessonId: string };
export function LessonActivities({ id, base }: { id: string; base: string }) {
  const { data, error, reload } = useData<Option[]>(
    "/staff/options/challenges",
  );
  const [selected, setSelected] = useState("");
  const op = useMutation();
  const available = data?.filter((r) => !r.lessonId || r.lessonId === id) || [];
  const linked = available.filter((r) => r.lessonId === id);
  return (
    <section className="panel staff-section">
      <h2>Associated challenges</h2>
      {linked.map((c) => (
        <Link
          className="list-link"
          key={c.id}
          to={base + "/challenges/" + c.id}
        >
          {c.title}
        </Link>
      ))}
      <p>Link an unassigned activity or create a challenge for this lesson.</p>
      {error && <Problem error={error} retry={reload} />}
      <Field
        label="Unassigned challenge"
        value={selected}
        options={[
          { value: "", label: "Choose a challenge" },
          ...available
            .filter((r) => !r.lessonId)
            .map((x) => ({ value: x.id, label: x.title })),
        ]}
        onChange={setSelected}
      />
      <Errors error={op.error} />
      <div className="actions">
        <button
          className="btn quiet small"
          disabled={!selected || op.busy}
          onClick={() =>
            void op.run(
              () =>
                request("/staff/lessons/" + id + "/assign-challenge", "POST", {
                  challengeId: selected,
                  revision: data?.find((c) => c.id === selected)?.revision,
                }),
              "Challenge linked.",
              () => {
                setSelected("");
                reload();
              },
            )
          }
        >
          {op.busy ? "Linking…" : "Link challenge"}
        </button>
        <Link
          className="link"
          to={base + "/challenges/new?lesson=" + encodeURIComponent(id)}
        >
          Create a challenge
        </Link>
      </div>
    </section>
  );
}
