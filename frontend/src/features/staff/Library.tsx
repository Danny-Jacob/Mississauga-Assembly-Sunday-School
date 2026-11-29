import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { useData, useDebounced } from "../../hooks/useData";
import { Loading, Problem, Empty } from "../../components/Feedback";
import { Pager } from "../../components/Elements";
import { SearchField } from "../../components/SearchField";
import {
  collections,
  singular,
  StaffHead,
  baseFor,
  RemoveDialog,
} from "./common";
import type { Account, Kind, Meta, PageData } from "../../types";
export default function Library({ kind, user }: { kind: Kind; user: Account }) {
  const [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [remove, setRemove] = useState<Meta | null>(null);
  const base = baseFor(user.role) + "/" + kind;
  const { data, loading, error, reload } = useData<PageData<Meta>>(
    "/staff/content/" +
      kind +
      "?q=" +
      encodeURIComponent(useDebounced(search)) +
      "&status=" +
      status +
      "&page=" +
      page,
  );
  return (
    <>
      <StaffHead eyebrow="Content library" title={collections[kind]}>
        <Link className="btn" to={base + "/new"}>
          <Plus size={18} />
          New {singular[kind]}
        </Link>
      </StaffHead>
      <div className="toolbar">
        <SearchField
          label="Search content"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          aria-label="Filter by editorial status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {["draft", "review", "published", "archived"].map((s) => (
            <option key={s}>{s}</option>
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
                {data.items.map((r) => {
                  const edit =
                    user.role === "ADMIN" ||
                    (r.ownerId === user.id &&
                      ["draft", "review"].includes(r.status!));
                  return (
                    <article key={r.id}>
                      <div>
                        <Link
                          className="record-name"
                          to={base + "/" + r.id + (edit ? "" : "/copy")}
                        >
                          {r.title}
                        </Link>
                        <small>
                          Updated{" "}
                          {new Date(r.updatedAt!).toLocaleDateString("en-CA")}
                        </small>
                      </div>
                      <span className="tag">{r.status}</span>
                      <div className="row">
                        <Link
                          className="text-btn"
                          to={base + "/" + r.id + (edit ? "" : "/copy")}
                        >
                          {edit ? "Edit" : "Copy to draft"}
                        </Link>
                        {(user.role === "ADMIN" ||
                          (r.ownerId === user.id &&
                            kind === "challenges" &&
                            r.status === "draft")) && (
                          <button
                            className="text-btn delete"
                            onClick={() => setRemove(r)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <Empty>
                No matching records. Create a {singular[kind]} to get started.
              </Empty>
            )}
            <Pager page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )
      )}
      {remove && (
        <RemoveDialog
          title={remove.title}
          path={"/staff/content/" + kind + "/" + remove.id}
          revision={remove.revision!}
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
