import { useState } from "react";
import { useParams } from "react-router-dom";
import { CalendarDays, ZoomIn } from "lucide-react";
import { Back, Picture, Sample } from "../components/Elements";
import { Loading, Problem, Modal } from "../components/Feedback";
import { Video } from "../components/Media";
import { useDetailMeta } from "../app/Metadata";
import { useData } from "../hooks/useData";
import type { Gathering, Picture as ImageItem } from "../types";
import { dateLabel } from "../types";
export default function EventDetail() {
  const { id } = useParams();
  const {
    data: e,
    error,
    loading,
    reload,
  } = useData<Gathering>("/public/events/" + id);
  const [image, setImage] = useState<ImageItem | null>(null);
  useDetailMeta(e?.title, e?.description);
  return (
    <div className="wrap narrow pad reading">
      <Back to="/events">Events &amp; gallery</Back>
      {loading ? (
        <Loading />
      ) : error ? (
        <Problem error={error} retry={reload} />
      ) : (
        e && (
          <>
            <div className="eyebrow">
              {e.stage === "upcoming" ? "Upcoming event" : "Previous event"} ·{" "}
              {e.category}
            </div>
            <h1>{e.title}</h1>
            <div className="row">
              <CalendarDays size={18} />
              {dateLabel(e.date)}
            </div>
            <Sample on={e.sample} />
            {e.image && (
              <Picture className="cover" src={e.image} alt={e.imageAlt} />
            )}
            <p className="preline">{e.description}</p>
            {e.gallery.length > 0 && (
              <>
                <h2>In the gallery</h2>
                <div className="gallery">
                  {e.gallery.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setImage(img)}
                      aria-label={"Enlarge " + img.alt}
                    >
                      <Picture src={img.url} alt={img.alt} />
                      <ZoomIn size={18} />
                    </button>
                  ))}
                </div>
              </>
            )}
            {e.video && (
              <>
                <h2>Event video</h2>
                <Video url={e.video} poster={e.image} />
              </>
            )}
          </>
        )
      )}
      {image && (
        <Modal title="Gallery image" onClose={() => setImage(null)}>
          <Picture className="cover" src={image.url} alt={image.alt} />
          <p>{image.alt}</p>
        </Modal>
      )}
    </div>
  );
}
