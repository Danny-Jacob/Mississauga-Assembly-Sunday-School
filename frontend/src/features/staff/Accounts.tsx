import { useState } from "react";
import { useData, useDebounced } from "../../hooks/useData";
import { request } from "../../services/api";
import type { Account, PageData } from "../../types";
import { Loading, Problem, Empty, Modal } from "../../components/Feedback";
import { Pager } from "../../components/Elements";
import { SearchField } from "../../components/SearchField";
import { StaffHead, Field, useMutation, Errors, RemoveDialog } from "./common";
function AccountForm({
  row,
  close,
  done,
}: {
  row: Account | null;
  close: () => void;
  done: () => void;
}) {
  const [username, setName] = useState(row?.username || ""),
    [password, setPassword] = useState(""),
    [role, setRole] = useState<string>(row?.role || "TEACHER"),
    [active, setActive] = useState(row?.active ?? true);
  const op = useMutation();
  return (
    <Modal
      title={row ? "Edit staff account" : "New staff account"}
      onClose={() => {
        if (!op.busy) close();
      }}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void op.run(
            () =>
              request(
                "/staff/accounts" + (row ? "/" + row.id : ""),
                row ? "PUT" : "POST",
                {
                  record: { username, password, role, active },
                  ...(row ? { revision: row.revision } : {}),
                },
              ),
            "Account saved.",
            done,
          );
        }}
      >
        <fieldset disabled={op.busy}>
          <Field
            label="Username"
            value={username}
            onChange={setName}
            required
          />
          <Field
            label={row ? "New password (optional)" : "Password"}
            type="password"
            value={password}
            onChange={setPassword}
            required={!row}
            help="Use at least 12 characters and at most 72 bytes."
          />
          <Field
            label="Role"
            value={role}
            options={["TEACHER", "ADMIN"]}
            onChange={setRole}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
            />
            Active account
          </label>
          <p className="hint">
            Saving account changes ends its existing sessions.
          </p>
          <Errors error={op.error} />
          <button className="btn" disabled={op.busy}>
            {op.busy ? "Saving…" : "Save account"}
          </button>
        </fieldset>
      </form>
    </Modal>
  );
}
export default function Accounts({ currentId }: { currentId: string }) {
  const [edit, setEdit] = useState<Account | null | undefined>(undefined),
    [remove, setRemove] = useState<Account | null>(null),
    [search, setSearch] = useState(""),
    [page, setPage] = useState(1);
  const { data, loading, error, reload } = useData<PageData<Account>>(
    "/staff/accounts?page=" +
      page +
      "&q=" +
      encodeURIComponent(useDebounced(search)),
  );
  return (
    <>
      <StaffHead eyebrow="Administration" title="Staff accounts">
        <button className="btn" onClick={() => setEdit(null)}>
          Add account
        </button>
      </StaffHead>
      <p>
        Accounts grant staff access. Public introductions are managed under
        Teacher profiles.
      </p>
      <div className="toolbar">
        <SearchField
          label="Search accounts"
          placeholder="Search usernames"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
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
                {data.items.map((u) => (
                  <article key={u.id}>
                    <div>
                      <strong>{u.username}</strong>
                      <small>
                        {u.role} · {u.active ? "Active" : "Inactive"}
                      </small>
                    </div>
                    <div className="row">
                      <button className="text-btn" onClick={() => setEdit(u)}>
                        Edit
                      </button>
                      {currentId !== u.id && (
                        <button
                          className="text-btn delete"
                          onClick={() => setRemove(u)}
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <Empty>No matching accounts.</Empty>
            )}
            <Pager page={data.page} pages={data.pages} onChange={setPage} />
          </>
        )
      )}
      {edit !== undefined && (
        <AccountForm
          row={edit}
          close={() => setEdit(undefined)}
          done={() => {
            setEdit(undefined);
            reload();
          }}
        />
      )}
      {remove && (
        <RemoveDialog
          title={remove.username}
          path={"/staff/accounts/" + remove.id}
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
