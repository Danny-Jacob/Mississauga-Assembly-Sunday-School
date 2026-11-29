import { Link } from "react-router-dom";
import { PageHead, Picture, Sample } from "../components/Elements";
import { Directory } from "../components/Directory";
import { dateLabel, ageGroups, type Lesson } from "../types";
export default function Lessons() {
  return (
    <>
      <PageHead label="Learn together" title="Weekly Bible lessons">
        Choose a story, read the passage and take a question home.
      </PageHead>
      <Directory<Lesson>
        resource="lessons"
        placeholder="Search by lesson, theme or Bible passage"
        filters={[
          {
            key: "ageGroup",
            label: "All age groups",
            options: ageGroups.map((x) => ({ value: x, label: x })),
          },
        ]}
        render={(l) => (
          <article className="content-card">
            <Link to={"/lessons/" + l.id}>
              <Picture src={l.image} alt={l.imageAlt} />
              <div>
                <span className="eyebrow">{l.reference}</span>
                <h2>{l.title}</h2>
                <p>{l.intro}</p>
                <div className="row">
                  <span className="tag">{l.ageGroup}</span>
                  <span className="subtle">{dateLabel(l.date, true)}</span>
                </div>
                <Sample on={l.sample} />
              </div>
            </Link>
          </article>
        )}
      />
    </>
  );
}
