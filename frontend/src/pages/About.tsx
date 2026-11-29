import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { BookOpen, UsersRound } from "lucide-react";
import { PageHead, Picture, Sample } from "../components/Elements";
import { Loading, Problem, Empty } from "../components/Feedback";
import { useData } from "../hooks/useData";
import type { Settings, Teacher } from "../types";
export default function About() {
  const { data, error, loading, reload } = useData<{
    settings: Settings;
    teachers: Teacher[];
  }>("/public/about");
  const { hash } = useLocation();
  useEffect(() => {
    if (data && hash === "#teachers")
      document.getElementById("teachers")?.scrollIntoView();
  }, [hash, data]);
  return (
    <>
      <PageHead label="Mississauga Assembly" title="Our Sunday School">
        A place to open the Bible, ask questions and learn alongside one
        another.
      </PageHead>
      <div className="wrap pad">
        {loading ? (
          <Loading />
        ) : error ? (
          <Problem error={error} retry={reload} />
        ) : (
          data && (
            <>
              <section className="about-split">
                <div>
                  <div className="eyebrow">
                    <BookOpen size={17} />
                    Our purpose
                  </div>
                  <h2>{data.settings.schoolName}</h2>
                  <p className="intro preline">{data.settings.about}</p>
                </div>
                <Picture
                  src="/art/garden.webp"
                  alt="A watering can sprinkles a young seedling."
                />
              </section>
              <section className="note-block peach faith">
                <h2>Statement of faith</h2>
                <p className="preline">
                  {data.settings.faith ||
                    "The church’s approved statement of faith will appear here when it is supplied."}
                </p>
              </section>
              <section id="teachers">
                <div className="section-heading">
                  <div>
                    <div className="eyebrow">
                      <UsersRound size={17} />
                      Teaching team
                    </div>
                    <h2>Meet our teachers</h2>
                  </div>
                </div>
                {data.teachers.length ? (
                  <div className="card-grid">
                    {data.teachers.map((t) => (
                      <article className="teacher-profile" key={t.id}>
                        {t.image ? (
                          <Picture src={t.image} alt={t.imageAlt} />
                        ) : (
                          <div className="teacher-icon">
                            <UsersRound size={30} />
                          </div>
                        )}
                        <div>
                          <h3>{t.title}</h3>
                          <strong>{t.role}</strong>
                          <p>{t.bio}</p>
                          {t.ageGroup && (
                            <span className="tag">{t.ageGroup}</span>
                          )}
                          <Sample on={t.sample} />
                        </div>
                      </article>
                    ))}
                  </div>
                ) : (
                  <Empty>
                    The teaching team’s profiles will appear here once approved.
                  </Empty>
                )}
              </section>
            </>
          )
        )}
      </div>
    </>
  );
}
