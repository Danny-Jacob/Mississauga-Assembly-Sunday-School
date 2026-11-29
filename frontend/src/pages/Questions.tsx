import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { PageHead, Sample, Pager } from "../components/Elements";
import { Loading, Problem, Empty } from "../components/Feedback";
import VisitorForm from "../features/forms/VisitorForm";
import { useData } from "../hooks/useData";
import { categories, type FAQ, type PageData } from "../types";
export default function Questions() {
  const [cat, setCat] = useState("");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = useData<PageData<FAQ>>(
    "/public/questions?category=" + encodeURIComponent(cat) + "&page=" + page,
  );
  return (
    <>
      <PageHead label="Ask & discover" title="Bible Q&A" tone="sky">
        Browse questions, explore a passage or send a question to the teaching
        team.
      </PageHead>
      <div className="wrap pad form-layout">
        <section>
          <h2>Frequently asked questions</h2>
          <label className="field filter-label">
            Filter by category
            <select
              value={cat}
              onChange={(e) => {
                setCat(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All categories</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          {loading ? (
            <Loading />
          ) : error ? (
            <Problem error={error} retry={reload} />
          ) : (
            data && (
              <>
                {data.items.length ? (
                  data.items.map((q) => (
                    <details className="faq" key={q.id}>
                      <summary>
                        {q.title}
                        <ChevronDown size={18} />
                      </summary>
                      <span className="eyebrow">{q.category}</span>
                      <p className="preline">{q.answer}</p>
                      <Sample on={q.sample} />
                    </details>
                  ))
                ) : (
                  <Empty>
                    There are no approved answers in this category yet.
                  </Empty>
                )}
                <Pager page={data.page} pages={data.pages} onChange={setPage} />
              </>
            )
          )}
        </section>
        <VisitorForm />
      </div>
    </>
  );
}
