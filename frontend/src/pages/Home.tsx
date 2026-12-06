import { Link } from "react-router-dom";
import {
  BookMarked,
  BookOpen,
  CalendarDays,
  Heart,
  MessageCircle,
  Puzzle,
  Sun,
  UsersRound,
  Quote,
} from "lucide-react";
import { Picture, Sprig, Sample } from "../components/Elements";
import { Empty, Loading, Problem } from "../components/Feedback";
import { useData } from "../hooks/useData";
import { dateLabel, activityNames, type HomeData } from "../types";
import "../styles/home.css";
function Hero({ lessonId, copy }: { lessonId?: string; copy?: {title:string; intro:string} }) {
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sun size={20} /> Welcome to Sunday School
          </div>
          <h1>
            {copy?.title || <>Little hearts,
            <br />
            <em>
              big faith.
              <svg viewBox="0 0 265 15" aria-hidden="true">
                <path
                  d="M4 9Q114-2 259 7M40 13Q147 5 225 10"
                  fill="none"
                  stroke="#ebb449"
                  strokeWidth="4"
                  strokeLinecap="round"
                />
              </svg>
            </em></>}
          </h1>
          <p>
            {copy?.intro || "Explore Bible stories, learn a verse by heart, and grow together at Mississauga Assembly Sunday School."}
          </p>
          <div className="actions">
            <Link
              to={lessonId ? "/lessons/" + lessonId : "/lessons"}
              className="btn"
            >
              <BookOpen size={19} />
              This week’s lesson
            </Link>
            <Link to="/challenges" className="btn quiet">
              <Puzzle size={18} />
              Try a challenge
            </Link>
          </div>
        </div>
        <div className="hero-art">
          <svg className="sun-marks" aria-hidden="true" viewBox="0 0 61 62">
            <path
              d="M29 22 15 5m29 12 2-14M20 37 4 33"
              fill="none"
              stroke="currentColor"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
          </svg>
          <figure className="photo-frame">
            <span className="washi" aria-hidden="true" />
            <Picture
              eager
              src="/art/hero.webp"
              alt="Three children share an open book beneath a leafy tree."
            />
          </figure>
          <Sprig />
        </div>
      </div>
    </section>
  );
}
export default function Home() {
  const { data, error, loading, reload } = useData<HomeData>("/public/home");
  const lesson = data?.lesson;
  const c = data?.challenge;
  const s = data?.settings;
  return (
    <>
      <Hero copy={data?.settings.pageCopy?.home} lessonId={lesson?.id} />
      {loading && <Loading />}
      {error && (
        <div className="wrap">
          <Problem error={error} retry={reload} />
        </div>
      )}
      {data && (
        <>
          {s?.announcement && (
            <aside className="wrap announcement">
              <Sun size={18} />
              {s.announcement}
            </aside>
          )}
          <section className="wrap weekly">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="line" /> Weekly field notes
                </div>
                <h2>This week at Sunday School</h2>
              </div>
              {lesson && (
                <span className="date-chip">
                  <CalendarDays size={16} />
                  {dateLabel(lesson.date)}
                </span>
              )}
            </div>
            {!lesson && !s?.verse && (
              <Empty>
                The next lesson and memory verse will appear here when the
                teaching team publishes them.
              </Empty>
            )}
            <div className="weekly-grid">
              {lesson && (
                <article className="lesson-feature">
                  <div className="feature-text">
                    <div className="eyebrow">
                      <BookOpen size={16} />
                      {lesson.sample ? "Sample lesson" : "Featured lesson"}
                    </div>
                    <h3>
                      <Link to={"/lessons/" + lesson.id}>{lesson.title}</Link>
                    </h3>
                    <div className="subtle">{lesson.reference}</div>
                    <p>{lesson.intro}</p>
                    <Link className="link" to={"/lessons/" + lesson.id}>
                      Explore the lesson
                    </Link>
                  </div>
                  <Picture src={lesson.image} alt={lesson.imageAlt} />
                </article>
              )}
              {s?.verse && (
                <article className="verse-note">
                  <div className="eyebrow">
                    <BookMarked size={16} />
                    Memory verse
                  </div>
                  <Quote className="quote-icon" size={44} aria-hidden="true" />
                  <blockquote>“{s.verse}”</blockquote>
                  <cite>{s.verseRef}</cite>
                </article>
              )}
            </div>
          </section>
          {c && (
            <section className="wrap challenge-band">
              <div className="challenge-emblem">
                <Puzzle size={50} strokeWidth={1.5} />
              </div>
              <div>
                <div className="eyebrow">
                  {c.sample
                    ? "Sample memory challenge"
                    : "Featured memory challenge"}
                </div>
                <h2>{c.title}</h2>
                <p>
                  {activityNames[c.type]} · {c.reference} · {c.difficulty}
                </p>
              </div>
              <Link className="btn gold" to={"/challenges/" + c.id}>
                Start the challenge
              </Link>
            </section>
          )}
          <section className="community">
            <div className="wrap">
              <div className="section-heading">
                <div>
                  <div className="eyebrow">
                    <span className="line" />
                    Our community
                  </div>
                  <h2>Gather &amp; remember</h2>
                </div>
                <Link className="link" to="/events">
                  All events
                </Link>
              </div>
              <div className="event-pair">
                {[
                  ...data.upcoming.slice(0, 1),
                  ...data.previous.slice(0, 1),
                ].map((e) => (
                  <Link
                    className="event-mini"
                    key={e.id}
                    to={"/events/" + e.id}
                  >
                    <Picture src={e.image} alt={e.imageAlt} />
                    <div>
                      <span className="eyebrow">
                        {e.stage === "upcoming"
                          ? "Coming up"
                          : "Past highlight"}
                      </span>
                      <h3>{e.title}</h3>
                      <span>{dateLabel(e.date, true)}</span>
                      <Sample on={e.sample} />
                    </div>
                  </Link>
                ))}
                {!data.upcoming.length && !data.previous.length && (
                  <p>
                    New events will appear here when the team publishes them.
                  </p>
                )}
              </div>
            </div>
          </section>
          <section className="wrap next-steps">
            <div className="section-heading">
              <div>
                <div className="eyebrow">
                  <span className="line" />
                  Beyond the lesson
                </div>
                <h2>Let’s stay connected</h2>
              </div>
            </div>
            <div className="connect-grid">
              {[
                {
                  to: "/about#teachers",
                  icon: UsersRound,
                  title: "Meet our teachers",
                  text: data.teachers.length
                    ? data.teachers[0].title +
                      " · " +
                      data.teachers[0].role +
                      ". Meet the teaching team."
                    : "Our teachers guide children through Bible stories, memory verses and questions.",
                },
                {
                  to: "/prayer",
                  icon: Heart,
                  title: "Prayer Corner",
                  text: "Share a prayer request privately with the church team.",
                },
                {
                  to: "/questions",
                  icon: MessageCircle,
                  title: "Bible Q&A",
                  text: "Bring a Bible question or explore an answer together.",
                },
              ].map((x) => (
                <Link key={x.to} to={x.to}>
                  <x.icon size={25} />
                  <h3>{x.title}</h3>
                  <p>{x.text}</p>
                </Link>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}
