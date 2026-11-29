import { useState } from "react";
import { Play } from "lucide-react";
import { mediaUrl } from "../services/api";
export function Video({ url, poster }: { url: string; poster?: string }) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  if (!url) return null;
  const youtube = url.match(
    /^https:\/\/(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([A-Za-z0-9_-]{11})$/,
  );
  const vimeo = url.match(/^https:\/\/vimeo\.com\/(\d+)$/);
  if (!open)
    return (
      <button className="video-cover" onClick={() => setOpen(true)}>
        {poster && <img src={mediaUrl(poster)} loading="lazy" alt="" />}
        <span>
          <Play size={16} fill="currentColor" /> Load video
        </span>
      </button>
    );
  if (youtube || vimeo)
    return (
      <iframe
        className="video"
        title="Educational video"
        src={
          youtube
            ? "https://www.youtube-nocookie.com/embed/" + youtube[1]
            : "https://player.vimeo.com/video/" + vimeo![1]
        }
        referrerPolicy="no-referrer"
        allowFullScreen
      />
    );
  if (failed) {
    return (
      <div className="problem" role="alert">
        <div>
          <strong>This video couldn’t be played.</strong>
          <p>Check your connection or try opening the video in your browser.</p>
          <div className="actions">
            <button className="btn quiet small" onClick={() => setFailed(false)}>Retry video</button>
            <a className="link" href={mediaUrl(url)}>Open video file</a>
          </div>
        </div>
      </div>
    );
  }
  return (
    <video
      className="video"
      controls
      preload="metadata"
      onError={() => setFailed(true)}
      poster={poster ? mediaUrl(poster) : undefined}
      src={mediaUrl(url)}
    />
  );
}
