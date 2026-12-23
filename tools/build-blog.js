/* Turns blog-src/*.md into blog/*.html and writes sitemap.xml.
   Run after changing a post:  node tools/build-blog.js
   Optional front matter: date: 2027-01-31 (first published), updated: 2027-02-10 */
"use strict";
const fs = require("fs"), path = require("path"), R = path.join(__dirname, "..");
const SITE = "https://asgeosolutions.com", FIRST = "2026-12-24";
const GROUPS = ["Buying guides", "Levelling", "Total stations", "GPS and land", "Care and repair", "Concrete testing"];
const CATS = { "levels-theodolites": "levels and theodolites", "gps-handheld": "handheld GPS", "prisms-miniprisms": "prisms and mini prisms", reflectors: "reflectors",
  tripods: "tripods", "levelling-staffs": "levelling staffs", "batteries-chargers": "batteries and chargers", "laser-distance-meters": "laser distance meters", "test-hammer": "test hammers", accessories: "accessories" };
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const inline = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2">$1</a>');
const ld = (o) => '<script type="application/ld+json">' + JSON.stringify(o).replace(/</g, "\\u003c") + "</script>";
const day = (d) => new Date(d + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

function html(md) {
  return md.trim().split(/\n\s*\n|\n(?=## )|(?<=^## .*)\n/m).map((b) => {
    if (b.startsWith("## ")) return "<h2>" + inline(b.slice(3)) + "</h2>";
    return b.split(/\n/).reduce((runs, l) => {                 // a paragraph line may run straight into a list or table
      const k = l.startsWith("|") ? "table" : l.startsWith("- ") ? "ul" : /^\d+\. /.test(l) ? "ol" : "p", last = runs[runs.length - 1];
      if (last && last.k === k) last.l.push(l); else runs.push({ k, l: [l] });
      return runs;
    }, []).map(({ k, l }) => {
      if (k === "p") return "<p>" + inline(l.join(" ")) + "</p>";
      if (k !== "table") return `<${k}>` + l.map((x) => "<li>" + inline(x.replace(/^(- |\d+\. )/, "")) + "</li>").join("") + `</${k}>`;
      const rows = l.map((r) => r.slice(1, r.lastIndexOf("|")).split("|").map((c) => inline(c.trim())));
      return '<div class="tablebox" tabindex="0" role="group" aria-label="Table"><table><thead><tr>' + rows[0].map((c) => (c ? `<th scope="col">${c}</th>` : "<td></td>")).join("") + "</tr></thead><tbody>" +
        rows.slice(1).map((r) => "<tr>" + r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join("") + "</tr>").join("") + "</tbody></table></div>";
    }).join("\n");
  }).join("\n");
}

const posts = fs.readdirSync(path.join(R, "blog-src")).filter((f) => f.endsWith(".md")).map((f) => {
  const p = { slug: f.slice(0, -3), date: FIRST }, lines = fs.readFileSync(path.join(R, "blog-src", f), "utf8").split("\n");
  let m; while ((m = /^(title|desc|img|cat|group|date|updated): (.+)$/.exec(lines[0]))) { p[m[1]] = m[2].trim(); lines.shift(); }
  for (const k of ["title", "desc", "img", "cat", "group"]) if (!p[k]) throw new Error(f + ": missing " + k);
  if (!GROUPS.includes(p.group) || !CATS[p.cat]) throw new Error(f + ": unknown group or cat");
  if (!fs.existsSync(path.join(R, "assets/photos", p.img + ".webp"))) throw new Error(f + ": no picture " + p.img);
  p.body = html(lines.join("\n")); p.mins = Math.max(2, Math.round(lines.join(" ").split(/\s+/).length / 200));
  return p;
});

const page = (o) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<base href="/">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)}</title>
<meta name="description" content="${esc(o.desc)}">
<link rel="canonical" href="${SITE}${o.url}">
<meta property="og:title" content="${esc(o.title)}">
<meta property="og:description" content="${esc(o.desc)}">
<meta property="og:type" content="${o.type}">
<meta property="og:url" content="${SITE}${o.url}">
<meta property="og:image" content="${SITE}/assets/og.jpg">
<meta name="theme-color" content="#07212e">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700&family=Barlow:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/site.css">
${ld(o.ld)}
</head>
<body data-page="blog">
<a class="skip" href="${o.url}#main">Skip to content</a>
<header data-header></header>

<main id="main">
${o.main}
</main>

<div data-footer></div>

<script defer src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js"></script>
<script defer src="js/config.js"></script>
<script defer src="js/supabase-client.js"></script>
<script defer src="js/photos.js"></script>
<script defer src="js/site.js"></script>
<script defer src="js/scene.js"></script>
</body>
</html>
`;
const ORG = { "@type": "Organization", name: "A S Geosolutions", url: SITE + "/", logo: { "@type": "ImageObject", url: SITE + "/assets/logo.png" } };
const card = (p, h) => `<a class="post" href="/blog/${p.slug}"><span class="pic"><img src="assets/photos/${p.img}.webp" alt="" loading="lazy" width="1000" height="750"></span><${h}>${esc(p.title)}</${h}><span class="say">${esc(p.desc)}</span></a>`;

fs.rmSync(path.join(R, "blog"), { recursive: true, force: true }); fs.mkdirSync(path.join(R, "blog"));
for (const p of posts) {
  const url = "/blog/" + p.slug, same = posts.filter((x) => x !== p && x.group === p.group), other = posts.filter((x) => x !== p && x.group !== p.group && x.cat === p.cat);
  const i = posts.indexOf(p), rest = posts.slice(i + 1).concat(posts.slice(0, i)).filter((x) => !same.includes(x) && !other.includes(x));
  // start after this post, so every post gets links from others
  const k = same.findIndex((x) => x.slug > p.slug), more = same.slice(k < 0 ? 0 : k).concat(k < 0 ? [] : same.slice(0, k), other, rest).slice(0, 3);
  fs.writeFileSync(path.join(R, "blog", p.slug + ".html"), page({
    title: p.title, desc: p.desc, url, type: "article",
    ld: { "@context": "https://schema.org", "@graph": [
      { "@type": "BlogPosting", headline: p.title, description: p.desc, image: `${SITE}/assets/photos/${p.img}.webp`, datePublished: p.date, dateModified: p.updated || p.date, author: ORG, publisher: ORG, mainEntityOfPage: SITE + url, inLanguage: "en" },
      { "@type": "BreadcrumbList", itemListElement: [["Home", "/"], ["Blog", "/blog"], [p.title, url]].map(([name, u], n) => ({ "@type": "ListItem", position: n + 1, name, item: SITE + u })) }] },
    main: `<article>
<header class="page dark posthead"><canvas data-terrain aria-hidden="true"></canvas><div class="wrap">
  <div class="copy">
    <nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Blog</a></nav>
    <h1>${esc(p.title)}</h1>
    <p class="lead">${day(p.updated || p.date)}, ${p.mins} minute read</p>
  </div>
  <img class="pic" src="assets/photos/${p.img}.webp" alt="" width="1000" height="750">
</div></header>
<div class="wrap reading">
<div class="prose">
${p.body}
</div>
<aside class="help"><h2>Need this equipment?</h2><p>We sell ${CATS[p.cat]} in Kolkata, and service survey instruments.</p>
<a class="btn" href="/products?cat=${p.cat}">See ${CATS[p.cat]}</a><a class="btn red" href="tel:+918910888750">Call 89108 88750</a></aside>
</div>
</article>
<section class="band sky"><div class="wrap"><div class="top"><h2>Read next</h2><a class="link" href="/blog">All articles</a></div><div class="posts">
${more.map((x) => card(x, "h3")).join("\n")}
</div></div></section>` }));
}
fs.writeFileSync(path.join(R, "blog/index.html"), page({
  title: "Survey instrument guides and tips | A S Geosolutions", desc: "Plain guides to auto levels, total stations, GPS, land units and instrument care, from a survey instrument dealer in Kolkata.",
  url: "/blog", type: "website",
  ld: { "@context": "https://schema.org", "@type": "Blog", name: "A S Geosolutions blog", url: SITE + "/blog", publisher: ORG, blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE}/blog/${p.slug}`, datePublished: p.date })) },
  main: `<section class="page dark short"><canvas data-terrain aria-hidden="true"></canvas><div class="wrap"><div class="copy">
  <h1>Survey guides</h1>
  <p class="lead">How to choose, use and look after survey instruments.</p>
</div></div></section>
<div class="wrap shop">
${GROUPS.map((g) => [g, posts.filter((p) => p.group === g)]).filter((x) => x[1].length).map(([g, l]) => `<section class="group"><header><h2>${g}</h2></header><div class="posts">
${l.map((p) => card(p, "h3")).join("\n")}
</div></section>`).join("\n")}
</div>` }));

const urls = ["/", "/products", "/services", "/about", "/contact", "/quote", "/blog"].map((u) => [u]).concat(posts.map((p) => ["/blog/" + p.slug, p.updated || p.date]));
fs.writeFileSync(path.join(R, "sitemap.xml"), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(([u, d]) => `<url><loc>${SITE}${u}</loc>${d ? `<lastmod>${d}</lastmod>` : ""}</url>`).join("\n") + "\n</urlset>\n");
console.log(posts.length + " posts, " + urls.length + " addresses in the sitemap");
