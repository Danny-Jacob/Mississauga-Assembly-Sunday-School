import { useState, useEffect, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { useData, useDebounced } from "../hooks/useData";
import { Loading, Problem, Empty } from "./Feedback";
import { Pager } from "./Elements";
import { SearchField } from "./SearchField";
import type { PageData, Meta } from "../types";
type Filter = {
  key: string;
  label: string;
  options: { value: string; label: string }[];
};
export function Directory<T extends Meta>({
  resource,
  filters = [],
  placeholder,
  render,
}: {
  resource: string;
  filters?: Filter[];
  placeholder: string;
  render: (item: T) => ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const search = params.get("q") || "";
  const [draft, setDraft] = useState(search);
  const settled = useDebounced(draft);
  const [lastSearch, setLastSearch] = useState(search);
  useEffect(() => {
    if (search !== lastSearch) {
      setDraft(search);
      setLastSearch(search);
    }
  }, [search, lastSearch]);
  useEffect(() => {
    if (settled === draft && settled !== search) {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (settled) next.set("q", settled);
          else next.delete("q");
          next.delete("page");
          return next;
        },
        { replace: true },
      );
    }
  }, [settled, draft, search, setParams]);
  function change(key: string, value: string) {
    setParams((prev) => {
      const n = new URLSearchParams(prev);
      if (value) n.set(key, value);
      else n.delete(key);
      if (key !== "page") n.delete("page");
      return n;
    });
  }
  const { data, loading, error, reload } = useData<PageData<T>>(
    "/public/" + resource + "?" + params.toString(),
  );
  return (
    <div className="wrap pad">
      <div className="toolbar">
        <SearchField
          label={"Search " + resource}
          placeholder={placeholder}
          maxLength={100}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        {filters.map((f) => (
          <label key={f.key}>
            <span className="sr-only">{f.label}</span>
            <select
              value={params.get(f.key) || ""}
              onChange={(e) => change(f.key, e.target.value)}
            >
              <option value="">{f.label}</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        ))}
      </div>
      {loading ? (
        <Loading />
      ) : error ? (
        <Problem error={error} retry={reload} />
      ) : (
        data && (
          <>
            {data.items.length ? (
              <div className="card-grid">
                {data.items.map((item) => (
                  <div key={item.id}>{render(item)}</div>
                ))}
              </div>
            ) : (
              <Empty>No results. Try another search or filter.</Empty>
            )}
            <Pager
              page={data.page}
              pages={data.pages}
              onChange={(p) => change("page", String(p))}
            />
          </>
        )
      )}
    </div>
  );
}
