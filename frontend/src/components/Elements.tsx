import { useLocation } from "react-router-dom";
import { useData } from "../hooks/useData";
import type { PageCopy } from "../types";
import type { ReactNode } from "react";
import { BookOpen, ChevronLeft, Flower2, MapPin, Sprout } from "lucide-react";
import { Link } from "react-router-dom";
import { mediaUrl, mediaVariant } from "../services/api";
export function Logo() {
  return (
    <Link
      className="logo"
      to="/"
      aria-label="Mississauga Assembly Sunday School home"
    >
      <svg aria-hidden="true" viewBox="0 0 66 62" fill="none">
        <g stroke="#d88824" strokeWidth="3" strokeLinecap="round">
          <path d="M33 3v5M18 7l3 5M48 7l-3 5M8 16l5 3m45-3-5 3" />
          <path d="M21 23a12 12 0 0 1 24 0" fill="#f3b645" stroke="none" />
        </g>
        <path d="M5 23q15-2 26 8v25Q20 46 5 48z" fill="#367c62" />
        <path d="M61 23q-15-2-26 8v25q11-10 26-8z" fill="#154d3a" />
        <path
          d="M10 19q12 0 21 9v19q-8-8-21-9zm46 0q-12 0-21 9v19q8-8 21-9z"
          fill="#fff5d9"
          stroke="#24583f"
          strokeWidth="2.5"
        />
      </svg>
      <span>
        Mississauga Assembly<small>Sunday School</small>
      </span>
    </Link>
  );
}
export function Sprig() {
  return (
    <svg className="sprig" viewBox="0 0 85 82" aria-hidden="true" fill="none">
      <path
        d="M8 73Q45 66 68 9"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <g fill="currentColor">
        <ellipse cx="28" cy="57" rx="6" ry="15" transform="rotate(-32 28 57)" />
        <ellipse
          cx="41"
          cy="66"
          rx="15"
          ry="5.5"
          transform="rotate(-15 41 66)"
        />
        <ellipse
          cx="45"
          cy="39"
          rx="5.5"
          ry="14"
          transform="rotate(-25 45 39)"
        />
        <ellipse cx="62" cy="43" rx="13" ry="5" transform="rotate(-25 62 43)" />
        <ellipse cx="60" cy="22" rx="5" ry="12" transform="rotate(-12 60 22)" />
        <ellipse cx="73" cy="18" rx="10" ry="4" transform="rotate(-45 73 18)" />
      </g>
    </svg>
  );
}
export function Picture({
  src,
  alt = "",
  className = "",
  eager = false,
}: {
  src: string;
  alt?: string;
  className?: string;
  eager?: boolean;
}) {
  if (!src)
    return (
      <div className={"picture-fallback " + className}>
        <BookOpen size={44} />
      </div>
    );
  const responsive = [
    "/art/hero.webp",
    "/art/road.webp",
    "/art/picnic.webp",
    "/art/garden.webp",
  ].includes(src);
  const hero = src === "/art/hero.webp";
  return (
    <img
      className={className}
      src={mediaUrl(src)}
      srcSet={
        responsive
          ? mediaVariant(src, true) +
            (hero ? " 540w, " : " 420w, ") +
            mediaUrl(src) +
            (hero ? " 1080w" : " 840w")
          : undefined
      }
      sizes={responsive ? "(max-width: 720px) 94vw, 50vw" : undefined}
      width={hero ? 1080 : 840}
      height={hero ? 720 : 560}
      alt={alt}
      loading={eager ? "eager" : "lazy"}
      fetchPriority={eager ? "high" : undefined}
      decoding="async"
    />
  );
}
export function PageHead({
  label,
  title,
  children,
  tone = "sage",
}: {
  label: string;
  title: string;
  children?: ReactNode;
  tone?: string;
}) {
  const key = useLocation().pathname.split("/")[1];
  const copy = useData<PageCopy>("/public/page-copy").data?.[key];
  return (
    <header className={"page-head " + tone}>
      <div className="wrap">
        <div className="eyebrow">
          <Sprout size={17} />
          {label}
        </div>
        <h1>{copy?.title || title}</h1>
        {(copy?.intro || children) && <p>{copy?.intro || children}</p>}
      </div>
      <Flower2 className="head-flower" aria-hidden="true" />
    </header>
  );
}
export function Back({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="back" to={to}>
      <ChevronLeft size={17} />
      {children}
    </Link>
  );
}
export function Sample({ on }: { on?: boolean }) {
  return on ? <small className="sample">Sample content</small> : null;
}
export function Location() {
  return (
    <span className="subtle row">
      <MapPin size={15} />
      Mississauga, Ontario
    </span>
  );
}
export function Pager({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (n: number) => void;
}) {
  return pages > 1 ? (
    <nav className="pager" aria-label="Page navigation">
      <button
        className="btn quiet small"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span>
        Page {page} of {pages}
      </span>
      <button
        className="btn quiet small"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </nav>
  ) : null;
}
