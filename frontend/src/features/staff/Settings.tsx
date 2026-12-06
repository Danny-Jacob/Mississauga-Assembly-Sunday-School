import { useState } from "react";
import { useData } from "../../hooks/useData";
import { request } from "../../services/api";
import { Loading, Problem } from "../../components/Feedback";
import type { Meta, Settings as Site } from "../../types";
import { Field, StaffHead, useMutation, Errors } from "./common";
function Featured({
  kind,
  label,
  value,
  onChange,
}: {
  kind: string;
  label: string;
  value: string;
  onChange: (s: string) => void;
}) {
  const { data, error, reload } = useData<Meta[]>(
    "/staff/options/" + kind + "?status=published",
  );
  const opts = (data || []).map((r) => ({ value: r.id, label: r.title }));
  return (
    <>
      <Field
        label={label}
        value={value}
        options={[
          { value: "", label: "Automatic selection" },
          ...opts,
          ...(value && !opts.some((o) => o.value === value)
            ? [
                {
                  value,
                  label: "Previously selected content — choose a replacement",
                },
              ]
            : []),
        ]}
        onChange={onChange}
      />
      {error && <Problem error={error} retry={reload} />}
    </>
  );
}
function SettingsForm({
  current,
  reload,
}: {
  current: Site;
  reload: () => void;
}) {
  const { revision, ...settings } = current;
  const [page, setPage] = useState("home");
  const [pageCopy, setPageCopy] = useState(settings.pageCopy || {});
  const [v, setV] = useState(() => ({
    schoolName: settings.schoolName,
    about: settings.about,
    faith: settings.faith,
    announcement: settings.announcement,
    verse: settings.verse,
    verseRef: settings.verseRef,
    featuredLesson: settings.featuredLesson,
    featuredChallenge: settings.featuredChallenge,
    featuredEvent: settings.featuredEvent,
  }));
  const op = useMutation();
  const set = (k: keyof typeof v, s: string) =>
    setV((old) => ({ ...old, [k]: s }));
  return (
    <form
      className="panel editing"
      onSubmit={(e) => {
        e.preventDefault();
        void op.run(
          () => request("/staff/settings", "PUT", { record: {...v, pageCopy}, revision }),
          "Website settings saved.",
          reload,
        );
      }}
    >
      <fieldset disabled={op.busy}>
        <h2>Public page introductions</h2>
        <Field label="Public page" value={page} onChange={setPage} options={["home","lessons","challenges","events","about","prayer","questions"]} />
        {(["title","intro"] as const).map(key => <Field key={key} label={key === "title" ? "Page heading" : "Page introduction"} area={key === "intro"} value={pageCopy[page]?.[key] || ""} help="Leave blank to use the original wording." onChange={value => setPageCopy(old => ({...old,[page]:{...(old[page] || {title:"",intro:""}),[key]:value}}))} />)}
        {(
          [
            ["schoolName", "School name"],
            ["about", "About our Sunday School"],
            ["faith", "Approved statement of faith"],
            ["announcement", "Homepage announcement"],
            ["verse", "Memory verse of the week"],
            ["verseRef", "Verse reference and translation"],
          ] as const
        ).map(([k, label]) => (
          <Field
            key={k}
            label={label}
            value={v[k]}
            area={["about", "faith", "verse"].includes(k)}
            onChange={(s) => set(k, s)}
            help={
              k === "faith"
                ? "Leave empty until the church supplies approved wording."
                : undefined
            }
          />
        ))}
        {(
          [
            ["lessons", "featuredLesson", "Featured lesson"],
            ["challenges", "featuredChallenge", "Featured challenge"],
            ["events", "featuredEvent", "Featured event"],
          ] as const
        ).map(([kind, key, label]) => (
          <Featured
            key={key}
            kind={kind}
            label={label}
            value={v[key]}
            onChange={(s) => set(key, s)}
          />
        ))}
        <Errors error={op.error} />
        {op.error?.status === 409 && (
          <button type="button" className="text-btn" onClick={reload}>
            Reload saved settings
          </button>
        )}
        <button className="btn" disabled={op.busy}>
          {op.busy ? "Saving…" : "Save site settings"}
        </button>
      </fieldset>
    </form>
  );
}
export default function Settings() {
  const { data, loading, error, reload } = useData<Site>("/staff/settings");
  return (
    <>
      <StaffHead eyebrow="Administration" title="Site settings" />
      {loading ? (
        <Loading />
      ) : error ? (
        <Problem error={error} retry={reload} />
      ) : (
        data && (
          <SettingsForm key={data.revision} current={data} reload={reload} />
        )
      )}
    </>
  );
}
