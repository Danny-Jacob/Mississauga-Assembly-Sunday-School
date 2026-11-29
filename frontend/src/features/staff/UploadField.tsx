import { useId, useRef, useState } from "react";
import { Upload, FileText } from "lucide-react";
import { upload, mediaUrl } from "../../services/api";
import { useToast } from "../../components/Feedback";
export default function UploadField({
  purpose,
  value,
  label,
  onChange,
  busyChange,
}: {
  purpose: string;
  value: string;
  label: string;
  onChange: (v: string) => void;
  busyChange: (delta: number) => void;
}) {
  const type = purpose.split("-")[1],
    id = useId();
  const [progress, setProgress] = useState<number | null>(null),
    [error, setError] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const say = useToast();
  const limit = type === "image" ? 6 : type === "video" ? 30 : 8;
  const accept =
    type === "image"
      ? "image/jpeg,image/png,image/webp"
      : type === "video"
        ? "video/mp4,video/webm"
        : "application/pdf";
  async function select(file?: File) {
    if (!file) return;
    setError("");
    if (file.size > limit * 1024 * 1024) {
      setError("Choose a file under " + limit + " MB.");
      return;
    }
    setProgress(0);
    busyChange(1);
    try {
      const r = await upload(file, purpose, setProgress);
      onChange(r.url);
      say("File uploaded. Save the record to attach it.");
    } catch (e) {
      setError((e as Error).message);
      say((e as Error).message, "error");
    } finally {
      setProgress(null);
      busyChange(-1);
      if (ref.current) ref.current.value = "";
    }
  }
  return (
    <div className="upload-field">
      <label htmlFor={id}>
        <Upload size={16} /> {label}
      </label>
      <input
        id={id}
        type="file"
        ref={ref}
        accept={accept}
        disabled={progress !== null}
        onChange={(e) => void select(e.target.files?.[0])}
      />
      <small>
        {type === "image"
          ? "JPEG, PNG or WebP"
          : type === "video"
            ? "MP4 or WebM"
            : "PDF"}{" "}
        · up to {limit} MB
      </small>
      {progress !== null && (
        <label>
          Uploading {progress}% <progress max={100} value={progress} />
        </label>
      )}
      {error && (
        <span role="alert" className="field-error">
          {error}
        </span>
      )}
      {value && (
        <div className="row">
          {type === "image" ? (
            <img
              className="upload-thumb"
              src={mediaUrl(value)}
              alt="Selected image preview"
            />
          ) : (
            <span>
              <FileText size={16} /> File attached
            </span>
          )}
          <button
            type="button"
            className="text-btn"
            onClick={() => onChange("")}
          >
            Remove attachment
          </button>
        </div>
      )}
    </div>
  );
}
