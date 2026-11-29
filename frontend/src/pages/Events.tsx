import { Link } from "react-router-dom";
import { PageHead, Picture, Sample } from "../components/Elements";
import { Directory } from "../components/Directory";
import { dateLabel, type Gathering } from "../types";
export default function Events() {
  return (
    <>
      <PageHead label="Church community" title="Events & gallery" tone="sky">
        See what’s coming up and revisit moments from earlier gatherings.
      </PageHead>
      <Directory<Gathering>
        resource="events"
        placeholder="Search events and galleries"
        filters={[
          {
            key: "stage",
            label: "Upcoming & previous",
            options: [
              { value: "upcoming", label: "Upcoming events" },
              { value: "completed", label: "Previous events" },
            ],
          },
        ]}
        render={(e) => (
          <article className="content-card">
            <Link to={"/events/" + e.id}>
              <Picture src={e.image} alt={e.imageAlt} />
              <div>
                <span className="eyebrow">
                  {e.stage === "upcoming" ? "Upcoming event" : "Previous event"}{" "}
                  · {e.category}
                </span>
                <h2>{e.title}</h2>
                <p>{dateLabel(e.date)}</p>
                <Sample on={e.sample} />
              </div>
            </Link>
          </article>
        )}
      />
    </>
  );
}
