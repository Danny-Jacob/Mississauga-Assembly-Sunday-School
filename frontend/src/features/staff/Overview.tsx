import { Link } from "react-router-dom";
import { BookOpen, Puzzle } from "lucide-react";
import { useData } from "../../hooks/useData";
import { Loading, Problem, Empty } from "../../components/Feedback";
import { StaffHead } from "./common";
import type { Meta } from "../../types";
const labels: Record<string, string> = {
  publishedLessons: "Published lessons",
  challenges: "Memory challenges",
  events: "Events",
  pendingQuestions: "Pending questions",
  pendingPrayers: "Pending prayer requests",
  ownDrafts: "My drafts",
};
export default function Overview({ base }: { base: string }) {
  const { data, loading, error, reload } = useData<{
    counts: Record<string, number>;
    recent: (Meta & { kind: string })[];
  }>("/staff/overview");
  return (
    <>
      <StaffHead eyebrow="Staff workspace" title="Overview" />
      {loading ? (
        <Loading />
      ) : error ? (
        <Problem error={error} retry={reload} />
      ) : (
        data && (
          <>
            <div className="stats">
              {Object.entries(data.counts).map(([k, v]) => (
                <div key={k}>
                  <strong>{v}</strong>
                  <span>{labels[k]}</span>
                </div>
              ))}
            </div>
            <div className="actions">
              <Link className="btn" to={base + "/lessons/new"}>
                <BookOpen size={17} />
                Create lesson
              </Link>
              <Link className="btn quiet" to={base + "/challenges/new"}>
                <Puzzle size={17} />
                Create challenge
              </Link>
            </div>
            <section className="staff-section">
              <h2>Recently updated</h2>
              {data.recent.length ? (
                <div className="records">
                  {data.recent.map((r) => (
                    <Link
                      key={r.kind + r.id}
                      to={base + "/" + r.kind + "/" + r.id}
                    >
                      <div>
                        <strong>{r.title}</strong>
                        <small>
                          {r.kind} ·{" "}
                          {new Date(r.updatedAt!).toLocaleDateString("en-CA")}
                        </small>
                      </div>
                      <span className="tag">{r.status}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <Empty>New content will appear here.</Empty>
              )}
            </section>
          </>
        )
      )}
    </>
  );
}
