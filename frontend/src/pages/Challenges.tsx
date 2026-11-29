import { Link } from "react-router-dom";
import {
  Blocks,
  CircleHelp,
  ListOrdered,
  ListChecks,
  Puzzle,
  WholeWord,
} from "lucide-react";
import { PageHead, Sample } from "../components/Elements";
import { Directory } from "../components/Directory";
import { activityNames, difficulties, type Challenge } from "../types";
const icons = {
  blanks: WholeWord,
  choice: ListChecks,
  sequence: ListOrdered,
  match: Puzzle,
  boolean: CircleHelp,
  words: Blocks,
};
export default function Challenges() {
  return (
    <>
      <PageHead label="Play & remember" title="Memory challenges" tone="peach">
        Choose an activity and put a Bible passage into practice. You can play
        without signing in.
      </PageHead>
      <Directory<Challenge>
        resource="challenges"
        placeholder="Search challenges"
        filters={[
          {
            key: "type",
            label: "All activity types",
            options: Object.entries(activityNames).map(([value, label]) => ({
              value,
              label,
            })),
          },
          {
            key: "difficulty",
            label: "All levels",
            options: difficulties.map((x) => ({ value: x, label: x })),
          },
        ]}
        render={(c) => {
          const Icon = icons[c.type];
          return (
            <article className={"activity-card type-" + c.type}>
              <Link to={"/challenges/" + c.id}>
                <div className="activity-top">
                  <span className="activity-icon">
                    <Icon size={29} />
                  </span>
                  <span className="tag">{c.difficulty}</span>
                </div>
                <span className="eyebrow">{activityNames[c.type]}</span>
                <h2>{c.title}</h2>
                <p>{c.instructions}</p>
                <span className="link">{c.reference}</span>
                <Sample on={c.sample} />
              </Link>
            </article>
          );
        }}
      />
    </>
  );
}
