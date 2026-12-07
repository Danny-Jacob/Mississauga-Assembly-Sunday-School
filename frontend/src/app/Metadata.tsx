import { useEffect, useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
export const titles: Record<string, string> = {
  "/": "Home",
  "/privacy": "Privacy policy",
  "/terms": "Terms of use",
  "/lessons": "Weekly lessons",
  "/challenges": "Memory challenges",
  "/events": "Events & gallery",
  "/about": "About our Sunday School",
  "/prayer": "Prayer Corner",
  "/questions": "Bible Q&A",
  "/staff": "Staff sign in",
};
const descriptions: Record<string, string> = {
  "/": "Explore weekly Bible lessons, memory challenges and family activities with Mississauga Assembly Sunday School.",
  "/lessons":
    "Find Bible passages, weekly teaching notes and family discussion questions in the lesson archive.",
  "/challenges":
    "Practise Bible verses with six types of interactive challenges. Visitors can play without registration.",
  "/events":
    "Explore upcoming gatherings and photo galleries from past Sunday School events.",
  "/about":
    "Meet the Sunday School teaching team and read about the purpose of Mississauga Assembly Sunday School.",
  "/prayer":
    "Send a prayer request privately to authorized church staff, with or without your name.",
  "/questions":
    "Browse published Bible questions and answers, or send a question for moderation.",
  "/staff": "Secure sign-in for Sunday School teachers and administrators.",
};
function putMeta(key: string, value: string, property = false) {
  const attr = property ? "property" : "name";
  let tag = document.head.querySelector<HTMLMetaElement>(
    "meta[" + attr + '="' + key + '"]',
  );
  if (!tag) {
    tag = document.createElement("meta");
    tag.setAttribute(attr, key);
    document.head.append(tag);
  }
  tag.content = value;
}
export function setMeta(title: string, description?: string) {
  document.title =
    title === "Home"
      ? "Mississauga Assembly Sunday School"
      : title + " | Mississauga Assembly Sunday School";
  const desc =
    description ||
    "Discover Bible lessons, memory verses and family activities with Mississauga Assembly Sunday School.";
  putMeta("description", desc);
  putMeta("og:title", document.title, true);
  putMeta("og:description", desc, true);
}
export function useDetailMeta(title?: string, description?: string) {
  useEffect(() => {
    if (title) setMeta(title, description);
  }, [title, description]);
}
export default function Metadata() {
  const loc = useLocation();
  const first = useRef(true);
  useLayoutEffect(() => {
    const base = "/" + loc.pathname.split("/")[1];
    setMeta(
      titles[loc.pathname] ||
        titles[base] ||
        (/^(\/(admin|teacher))/.test(loc.pathname)
          ? "Staff workspace"
          : "Page not found"),
      descriptions[loc.pathname],
    );
    putMeta(
      "robots",
      /^\/(staff|admin|teacher)(\/|$)/.test(loc.pathname)
        ? "noindex,nofollow"
        : "index,follow",
    );
    const canonical = document.querySelector<HTMLLinkElement>(
      "link[rel=canonical]",
    );
    const origin =
      import.meta.env.VITE_SITE_URL ||
      (canonical ? new URL(canonical.href).origin : "");
    if (origin) {
      let link = document.querySelector<HTMLLinkElement>("link[rel=canonical]");
      if (!link) {
        link = document.createElement("link");
        link.rel = "canonical";
        document.head.append(link);
      }
      link.href = new URL(loc.pathname, origin).href;
      putMeta("og:url", link.href, true);
    }
    if (!first.current) {
      window.scrollTo(0, 0);
      document.getElementById("main")?.focus({ preventScroll: true });
    }
    first.current = false;
  }, [loc.pathname]);
  return null;
}
