import { Link, useParams } from "react-router-dom";
import { BookOpen, Download, Puzzle } from "lucide-react";
import { Back, Picture, Sample } from "../components/Elements";
import { Video } from "../components/Media";
import { Loading, Problem } from "../components/Feedback";
import { useDetailMeta } from "../app/Metadata";
import { useData } from "../hooks/useData";
import { mediaUrl } from "../services/api";
import { dateLabel, type Lesson, type Challenge } from "../types";
export default function LessonDetail() {
  const { id } = useParams();
  const {
    data: l,
    loading,
    error,
    reload,
  } = useData<Lesson & { challenges: Challenge[] }>("/public/lessons/" + id);
  useDetailMeta(l?.title, l?.intro);
  if (loading) return <Loading />;
  if (error)
    return (
      <div className="wrap pad">
        <Back to="/lessons">All lessons</Back>
        <Problem error={error} retry={reload} />
      </div>
    );
  if (!l) return null;
  return (
    <div className="wrap pad">
      <Back to="/lessons">Weekly lessons</Back>
      <div className="detail-grid">
        <article className="reading">
          <div className="eyebrow">
            <BookOpen size={17} />
            Weekly lesson
          </div>
          <h1>{l.title}</h1>
          <div className="row">
            <span className="tag">{l.ageGroup}</span>
            <span>{dateLabel(l.date, true)}</span>
          </div>
          <Sample on={l.sample} />
          <p className="intro">{l.intro}</p>
          {l.image && (
            <Picture className="cover" src={l.image} alt={l.imageAlt} />
          )}
          <h2>Read together</h2>
          <div className="reference">
            {l.reference} · {l.theme}
          </div>
          {l.body.split(/\n\s*\n/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {l.points.length > 0 && (
            <>
              <h2>What to remember</h2>
              <ul>
                {l.points.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ul>
            </>
          )}
          {l.questions.length > 0 && (
            <>
              <h2>Talk about it</h2>
              <ol>
                {l.questions.map((x, i) => (
                  <li key={i}>{x}</li>
                ))}
              </ol>
            </>
          )}
          {l.video && (
            <>
              <h2>Watch together</h2>
              <Video url={l.video} poster={l.image} />
            </>
          )}
        </article>
        <aside className="side-stack">
          {l.verse && (
            <div className="note-block peach">
              <div className="eyebrow">Memory verse</div>
              <blockquote>“{l.verse}”</blockquote>
              <cite>{l.verseRef}</cite>
            </div>
          )}
          {l.challenges.length > 0 && (
            <div className="note-block sage">
              <Puzzle />
              <h2>Try a challenge</h2>
              {l.challenges.map((c) => (
                <Link
                  className="list-link"
                  key={c.id}
                  to={"/challenges/" + c.id}
                >
                  {c.title}
                </Link>
              ))}
            </div>
          )}
          {l.resources.length > 0 && (
            <div className="note-block sky">
              <Download />
              <h2>Take it home</h2>
              {l.resources.map((r, i) => (
                <a
                  className="list-link"
                  key={i}
                  href={mediaUrl(r.url)}
                  download
                >
                  {r.label}
                </a>
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
