import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { useData, useDebounced } from "../../hooks/useData";
import { request } from "../../services/api";
import { Loading, Problem, Empty, Modal } from "../../components/Feedback";
import { Pager } from "../../components/Elements";
import { SearchField } from "../../components/SearchField";
import { categories, type PageData } from "../../types";
import { StaffHead, Field, useMutation, Errors, RemoveDialog } from "./common";
type Kind = "prayers" | "questions";
interface Submission {
  id: string;
  name: string;
  email?: string;
  anonymous?: boolean;
  category: string;
  message: string;
  answer: string;
  status: string;
  submittedAt: string;
  revision: number;
}
function Review({
  kind,
  row,
  close,
  refresh,
}: {
  kind: Kind;
  row: Submission;
  close: () => void;
  refresh: () => void;
}) {
  const prayer = kind === "prayers",
    op = useMutation();
  const [status, setStatus] = useState(row.status),
    [message, setMessage] = useState(row.message),
    [answer, setAnswer] = useState(row.answer || ""),
    [category, setCategory] = useState(row.category || categories[0]);
  return (
    <Modal
      title={prayer ? "Private prayer request" : "Review question"}
      onClose={() => {
        if (!op.busy) close();
      }}
    >
      <p>
        <strong>{row.name || "Anonymous"}</strong> ·{" "}
        {new Date(row.submittedAt).toLocaleString("en-CA")}
      </p>
      {prayer && row.email && <p>{row.email}</p>}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void op.run(
            () =>
              request(
                "/staff/" + kind + "/" + row.id,
                "PATCH",
                prayer
                  ? { status, revision: row.revision }
                  : {
                      message,
                      answer,
                      category,
                      status,
                      revision: row.revision,
                    },
              ),
            prayer
              ? "Prayer request updated."
              : status === "approved"
                ? "Approved answer published."
                : "Moderation decision saved.",
            refresh,
          );
        }}
      >
        <fieldset disabled={op.busy}>
          {prayer ? (
            <p className="private-message preline">{row.message}</p>
          ) : (
            <>
              <Field
                label="Public question wording"
                value={message}
                onChange={setMessage}
                area
                required
              />
              <Field
                label="Category"
                value={category}
                onChange={setCategory}
                options={categories}
              />
              <Field
                label="Answer"
                value={answer}
                onChange={setAnswer}
                area
                help="Remove identifying details from the question and answer before approval."
              />
            </>
          )}
          <Field
            label="Status"
            value={status}
            onChange={setStatus}
            options={
              prayer
                ? ["pending", "reviewed", "handled"]
                : ["pending", "approved", "rejected"]
            }
          />
          <Errors error={op.error} />
          <button className="btn" disabled={op.busy}>
            {op.busy
              ? "Saving…"
              : !prayer && status === "approved"
                ? "Approve & publish"
                : "Save review"}
          </button>
        </fieldset>
      </form>
    </Modal>
  );
}
export default function Inbox({ kind }: { kind: Kind }) {
  const [status, setStatus] = useState(""),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1),
    [current, setCurrent] = useState<Submission | null>(null),
    [remove, setRemove] = useState<Submission | null>(null);
  const prayer = kind === "prayers";
  const { data, loading, error, reload } = useData<PageData<Submission>>(
    "/staff/" +
      kind +
      "?page=" +
      page +
      "&status=" +
      status +
      "&q=" +
      encodeURIComponent(useDebounced(search)),
  );
  return (
    <>
      <StaffHead
        eyebrow="Private staff inbox"
        title={prayer ? "Prayer requests" : "Question moderation"}
      />
      <p className="info-box">
        <ShieldCheck size={19} />
        {prayer
          ? "Only administrators can read this inbox."
          : "Only approved question wording and its answer appear publicly."}
      </p>
      <div className="toolbar">
        <SearchField
          label="Search submissions"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Review status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {(prayer
            ? ["pending", "reviewed", "handled"]
            : ["pending", "approved", "rejected"]
          ).map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </div>
      {loading ? (
        <Loading />
      ) : error ? (
        <Problem error={error} retry={reload} />
      ) : (
        data && (
          <>
            {data.items.length ? (
              <div className="records">
                {data.items.map((r) => (
                  <article key={r.id}>
                    <div>
                      <strong>{r.message.slice(0, 95)}</strong>
                      <small>
                        {new Date(r.submittedAt).toLocaleDateString("en-CA")} ·{" "}
                        {r.name || "Anonymous"}
                      </small>
                    </div>
                    <span className="tag">{r.status}</span>
                    <div className="row">
                      <button
                        className="text-btn"
                        onClick={() => setCurrent(r)}
                      >
                        Review
                      </button>
                      <button
                        className="text-btn delete"
                        onClick={() => setRemove(r)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty>No submissions match this view.</Empty>
            )}
            <Pager page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )
      )}
      {current && (
        <Review
          kind={kind}
          row={current}
          close={() => setCurrent(null)}
          refresh={() => {
            setCurrent(null);
            reload();
          }}
        />
      )}
      {remove && (
        <RemoveDialog
          title={prayer ? "Private prayer request" : "Visitor question"}
          path={"/staff/" + kind + "/" + remove.id}
          revision={remove.revision}
          onClose={() => setRemove(null)}
          onRemoved={() => {
            setRemove(null);
            reload();
          }}
        />
      )}
    </>
  );
}
