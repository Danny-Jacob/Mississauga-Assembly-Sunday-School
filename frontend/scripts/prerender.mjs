import fs from "node:fs/promises";
import path from "node:path";
import { loadEnv } from "vite";
const env = { ...loadEnv("production", process.cwd(), ""), ...process.env };
const dist = path.resolve("dist");
const template = await fs.readFile(path.join(dist, "index.html"), "utf8");
const origin = new URL(env.VITE_SITE_URL || env.URL || "http://localhost:5173")
  .origin;
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const pages = [
  [
    "/",
    "Mississauga Assembly Sunday School",
    "Little hearts, big faith.",
    "Explore Bible stories, learn a verse by heart, and grow together at Mississauga Assembly Sunday School.",
  ],
  [
    "/lessons",
    "Weekly Bible lessons",
    "Weekly Bible lessons",
    "Find a Bible passage, teaching notes, memory verse and family discussion questions in the lesson archive.",
  ],
  [
    "/challenges",
    "Memory challenges",
    "Memory challenges",
    "Practise a passage with missing words, matching pairs, story sequences and other activities. Visitors can play without registering.",
  ],
  [
    "/events",
    "Events & gallery",
    "Events & gallery",
    "Browse upcoming Sunday School gatherings and galleries from previous events.",
  ],
  [
    "/about",
    "About our Sunday School",
    "Our Sunday School",
    "Learn about the Sunday School, its teachers and the church’s approved statement of faith when available.",
  ],
  [
    "/prayer",
    "Prayer Corner",
    "Prayer Corner",
    "Send a prayer request privately to authorized staff. You can submit anonymously.",
  ],
  [
    "/questions",
    "Bible Q&A",
    "Bible Q&A",
    "Read moderated questions and published answers or send the teaching team a question.",
  ],
];
const urls = pages.map((p) => p[0]);
if (env.PRERENDER_API_URL) {
  const api = env.PRERENDER_API_URL.replace(/\/$/, "");
  for (const kind of ["lessons", "challenges", "events"]) {
    let page = 1,
      pagesCount = 1;
    do {
      const response = await fetch(
        api + "/public/" + kind + "?limit=100&page=" + page,
        { signal: AbortSignal.timeout(12000) },
      );
      if (!response.ok)
        throw new Error("Published catalog could not be read for " + kind);
      const { data } = await response.json();
      for (const row of data.items)
        urls.push("/" + kind + "/" + encodeURIComponent(row.id));
      pagesCount = data.pages;
      page++;
    } while (page <= pagesCount);
  }
}
const nav = pages
  .map(
    ([url, title]) =>
      '<a href="' + url + '">' + esc(url === "/" ? "Home" : title) + "</a>",
  )
  .join(" · ");
for (const [url, label, heading, description] of pages) {
  const title =
    url === "/" ? label : label + " | Mississauga Assembly Sunday School";
  const shell =
    '<header class="masthead"><div class="wrap bar"><a href="/" class="logo"><img src="/favicon.svg" width="45" height="45" alt=""/><span>Mississauga Assembly<small>Sunday School</small></span></a></div></header><main id="main" class="' +
    (url === "/" ? "hero" : "page-head sage") +
    '"><div class="wrap pad"><h1>' +
    esc(heading) +
    '</h1><p class="intro">' +
    esc(description) +
    "</p>" +
    (url === "/"
      ? '<a class="btn" href="/lessons">Explore weekly lessons</a>'
      : "") +
    '</div></main><footer class="wrap pad"><nav aria-label="Explore Sunday School">' +
    nav +
    "</nav><noscript><p>Enable JavaScript to load current lessons, participate in challenges and submit forms.</p></noscript></footer>";
  const head =
    '<link rel="canonical" href="' +
    esc(origin + url) +
    '"/><meta property="og:url" content="' +
    esc(origin + url) +
    '"/><meta property="og:image" content="' +
    esc(origin + "/art/hero.webp") +
    '"/>';
  const structured =
    url === "/"
      ? '<script type="application/ld+json">' +
        JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          name: "Mississauga Assembly Sunday School",
          url: origin + "/",
          inLanguage: "en-CA",
        }).replaceAll("<", "\\u003c") +
        "</script>"
      : "";
  let html = template
    .replace(/<title>.*?<\/title>/, "<title>" + esc(title) + "</title>")
    .replace(
      /(<meta name="description" content=")[^"]*/,
      "$1" + esc(description),
    )
    .replace(/(<meta property="og:title" content=")[^"]*/, "$1" + esc(title))
    .replace(
      /(<meta property="og:description" content=")[^"]*/,
      "$1" + esc(description),
    )
    .replace("</head>", head + structured + "</head>")
    .replace('<div id="root"></div>', '<div id="root">' + shell + "</div>");
  const directory = path.join(dist, url.slice(1));
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, "index.html"), html);
}
await fs.writeFile(
  path.join(dist, "sitemap.xml"),
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((u) => "<url><loc>" + esc(origin + u) + "</loc></url>").join("") +
    "</urlset>",
);
await fs.writeFile(
  path.join(dist, "robots.txt"),
  "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /teacher\nDisallow: /staff\nDisallow: /api/\nSitemap: " +
    origin +
    "/sitemap.xml\n",
);
let redirects = "";
if (env.API_PROXY_TARGET) {
  const target = new URL(env.API_PROXY_TARGET);
  if (
    target.protocol !== "https:" &&
    target.hostname !== "127.0.0.1" &&
    target.hostname !== "localhost"
  )
    throw new Error("API_PROXY_TARGET requires an HTTPS origin.");
  redirects = "/api/* " + target.origin + "/api/:splat 200!\n";
}
await fs.writeFile(
  path.join(dist, "_redirects"),
  redirects + "/* /index.html 200\n",
);
await fs.writeFile(
  path.join(dist, "_headers"),
  "/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n",
);
console.log(
  "Generated " +
    pages.length +
    " public HTML entry pages and " +
    urls.length +
    " sitemap entries for " +
    origin +
    ".",
);
