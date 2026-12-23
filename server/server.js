/* A S Geosolutions: website, admin API and database in one process.
   No packages needed. Everything that must survive a redeploy is in DATA_DIR. */
"use strict";
const http = require("node:http"), fs = require("node:fs"), path = require("node:path");
const crypto = require("node:crypto"), vm = require("node:vm"), zlib = require("node:zlib");
const { DatabaseSync } = require("node:sqlite");

const ROOT = path.join(__dirname, ".."), DATA = process.env.DATA_DIR || path.join(ROOT, "data");
const PORT = +process.env.PORT || 3000;
const SITE = (process.env.SITE_URL || "https://asgeosolutions.com").replace(/\/+$/, "");
const EMAIL = (process.env.ADMIN_EMAIL || "").trim().toLowerCase(), PASSWORD = process.env.ADMIN_PASSWORD || "";
const LOGIN_OK = EMAIL && PASSWORD.length >= 8;
const UPLOADS = path.join(DATA, "uploads"), BACKUPS = path.join(DATA, "backups");
const PHOTO_URL = "/storage/v1/object/public/products/";
fs.mkdirSync(UPLOADS, { recursive: true }); fs.mkdirSync(BACKUPS, { recursive: true });
if (!LOGIN_OK) console.error("Admin login is off: set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters.");

/* ---------- database ---------- */
const db = new DatabaseSync(path.join(DATA, "asg.db"));
db.exec(`
  pragma journal_mode = wal; pragma busy_timeout = 5000;
  create table if not exists categories (
    id integer primary key, name text not null unique, slug text not null unique,
    icon_path text, sort_order integer not null default 0, is_visible integer not null default 1);
  create table if not exists products (
    id integer primary key autoincrement, name text not null, category text not null, sub_category text, brand text,
    description text, image_url text, images text not null default '[]', is_visible integer not null default 1,
    sort_order integer not null default 0,
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')), updated_at text);
  create table if not exists quote_requests (
    id integer primary key autoincrement, name text not null, company text, phone text not null, email text,
    items text not null default '[]', notes text, status text not null default 'New',
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
  create table if not exists contact_messages (
    id integer primary key autoincrement, name text not null, phone text, email text, message text not null,
    is_read integer not null default 0,
    created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ','now')));
  create table if not exists sessions (token text primary key, login text not null, expires integer not null);
  create table if not exists meta (key text primary key, value text);`);

// First start only: fill the catalogue from the list that ships with the site.
if (!db.prepare("select 1 from meta where key = 'seeded'").get()) {
  const box = { window: {} };
  for (const f of ["config.js", "catalogue.js"]) vm.runInNewContext(fs.readFileSync(path.join(ROOT, "js", f), "utf8"), box);
  const cfg = box.window.ASG_CONFIG;
  db.exec("begin");
  const c = db.prepare("insert into categories (name, slug, icon_path, sort_order) values (?,?,?,?)");
  cfg.fallbackCategories.forEach((x, i) => c.run(x.name, x.slug, x.icon_path || null, i + 1));
  const p = db.prepare("insert into products (name, category, sub_category, brand, description, sort_order) values (?,?,?,?,?,?)");
  cfg.fallbackProducts.forEach((x, i) => p.run(x.name, x.category, x.sub_category || null, x.brand || null, x.description || null, i + 1));
  db.prepare("insert into meta values ('seeded', ?)").run(new Date().toISOString());
  db.exec("commit");
  console.log(`New database with ${cfg.fallbackProducts.length} products`);
}

/* ---------- what each caller may do ---------- */
const JSON_COLS = ["images", "items"], BOOL_COLS = ["is_visible", "is_read"];
const TABLES = {
  categories: { cols: ["id", "name", "slug", "icon_path", "sort_order", "is_visible"], public: ["select"], admin: ["select"] },
  products: { cols: ["id", "name", "category", "sub_category", "brand", "description", "image_url", "images", "is_visible", "sort_order", "created_at", "updated_at"],
    public: ["select"], admin: ["select", "insert", "update", "delete"],
    write: ["name", "category", "sub_category", "brand", "description", "image_url", "images", "is_visible", "sort_order", "updated_at"], need: ["name", "category"] },
  quote_requests: { cols: ["id", "name", "company", "phone", "email", "items", "notes", "status", "created_at"],
    public: ["insert"], admin: ["select", "insert", "update"], write: ["name", "company", "phone", "email", "items", "notes"], change: ["status"], need: ["name", "phone"] },
  contact_messages: { cols: ["id", "name", "phone", "email", "message", "is_read", "created_at"],
    public: ["insert"], admin: ["select", "insert", "update", "delete"], write: ["name", "phone", "email", "message"], change: ["is_read"], need: ["name", "message"] }
};
class Bad extends Error { constructor(status, text) { super(text); this.status = status; } }

const photoPath = (u) => { u = String(u); const i = u.indexOf(PHOTO_URL); return i < 0 ? u : u.slice(i + PHOTO_URL.length); };
function toDb(col, v) {
  if (col === "image_url") return v ? photoPath(v).slice(0, 500) : null;
  if (col === "images") return JSON.stringify((Array.isArray(v) ? v : []).slice(0, 20).map((x) => photoPath(x).slice(0, 500)));
  if (col === "items") return JSON.stringify((Array.isArray(v) ? v : []).slice(0, 100).map((x) => ({
    id: Number(x && x.id) || null, name: String((x && x.name) || "").slice(0, 200), qty: Math.min(9999, Math.max(1, Math.round(Number(x && x.qty)) || 1)) })));
  if (BOOL_COLS.includes(col)) return v ? 1 : 0;
  if (col === "sort_order") return Math.round(Number(v)) || 0;
  if (col === "status" && !["New", "Replied", "Closed"].includes(v)) throw new Bad(400, "Unknown status");
  return v == null || v === "" ? null : String(v).trim().slice(0, col === "message" || col === "notes" || col === "description" ? 5000 : 300);
}
function fromDb(row) {
  for (const k in row) {
    if (JSON_COLS.includes(k)) row[k] = JSON.parse(row[k] || "[]");
    else if (BOOL_COLS.includes(k)) row[k] = !!row[k];
  }
  return row;
}
function query(q, admin) {
  const t = Object.hasOwn(TABLES, q.table) && TABLES[q.table];
  if (!t) throw new Bad(404, "Unknown table");
  if (!(admin ? t.admin : t.public).includes(q.op)) throw new Bad(admin ? 403 : 401, "Please sign in");
  const col = (c) => { if (!t.cols.includes(c)) throw new Bad(400, "Unknown column"); return c; };
  const conds = [], args = [];
  for (const [c, v] of Array.isArray(q.eq) ? q.eq : []) { conds.push(col(c) + " = ?"); args.push(typeof v === "boolean" ? +v : typeof v === "number" ? v : String(v)); }
  if (!admin && q.op === "select") conds.push("is_visible = 1");
  const where = conds.length ? " where " + conds.join(" and ") : "";

  if (q.op === "select") {
    const out = {};
    if (q.count) out.count = db.prepare(`select count(*) n from ${q.table}${where}`).get(...args).n;
    if (q.head) return out;
    const cols = !q.cols || q.cols === "*" ? "*" : String(q.cols).split(",").map((c) => col(c.trim())).join(",");
    const order = (Array.isArray(q.order) ? q.order : []).map(([c, desc]) => col(c) + (desc ? " desc" : "")).concat("id").join(",");
    const rows = db.prepare(`select ${cols} from ${q.table}${where} order by ${order} limit ?`).all(...args, Math.min(5000, +q.limit || 5000)).map(fromDb);
    if (q.single && !rows.length) throw new Bad(404, "Not found");
    out.data = q.single ? rows[0] : rows;
    return out;
  }
  const values = q.values && typeof q.values === "object" ? q.values : {};
  if (q.op === "insert") {
    const cols = t.write.filter((c) => c in values), row = cols.map((c) => toDb(c, values[c]));
    for (const c of t.need) if (!row[cols.indexOf(c)]) throw new Bad(400, "Missing " + c);
    db.prepare(`insert into ${q.table} (${cols.join(",")}) values (${cols.map(() => "?").join(",")})`).run(...row);
    return { data: null };
  }
  if (!conds.length) throw new Bad(400, "Missing filter");       // never change a whole table
  if (q.op === "update") {
    const cols = (t.change || t.write).filter((c) => c in values), row = cols.map((c) => toDb(c, values[c]));
    if (!cols.length) throw new Bad(400, "Nothing to change");
    for (const c of t.need) if (cols.includes(c) && !row[cols.indexOf(c)]) throw new Bad(400, "Missing " + c);
    db.prepare(`update ${q.table} set ${cols.map((c) => c + " = ?").join(",")}${where}`).run(...row, ...args);
  } else db.prepare(`delete from ${q.table}${where}`).run(...args);
  return { data: null };
}

/* ---------- sign in ---------- */
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const LOGIN = sha(EMAIL + "\n" + PASSWORD);        // changing the password signs everyone out
const same = (a, b) => crypto.timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
const cookie = (req) => (/(?:^|;\s*)asg_session=([\w-]+)/.exec(req.headers.cookie || "") || [])[1];
function isAdmin(req) {
  const c = LOGIN_OK && cookie(req);
  return !!(c && db.prepare("select 1 from sessions where token = ? and login = ? and expires > ?").get(sha(c), LOGIN, Date.now()));
}
const setCookie = (req, v, age) => `asg_session=${v}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}` +
  (String(req.headers["x-forwarded-proto"]).startsWith("https") ? "; Secure" : "");

// The proxy adds the real address last.
const ip = (req) => String(req.headers["x-forwarded-for"] || req.socket.remoteAddress).split(",").pop().trim();
const hits = new Map();
function used(key, max, minutes, add = true) {
  const now = Date.now(), list = (hits.get(key) || []).filter((t) => now - t < minutes * 6e4);
  if (list.length >= max) return true;
  if (add) list.push(now);
  hits.set(key, list);
  return false;
}

/* ---------- photos and upkeep ---------- */
function imageType(b) {
  if (b.length < 12) return null;
  if (b.readUInt32BE(0) === 0x89504e47) return "png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return "webp";
  if (b.toString("latin1", 0, 4) === "GIF8") return "gif";
  return null;
}
// Uploaded photos that no product has used for a day are removed.
function tidy() {
  try {
    db.prepare("delete from sessions where expires < ?").run(Date.now());
    hits.clear();
    const inUse = db.prepare("select image_url, images from products").all().map((r) => r.image_url + " " + r.images).join(" ");
    for (const f of fs.readdirSync(UPLOADS)) {
      const file = path.join(UPLOADS, f);
      if (!inUse.includes(f) && Date.now() - fs.statSync(file).mtimeMs > 864e5) fs.unlinkSync(file);
    }
    const today = path.join(BACKUPS, "asg-" + new Date().toISOString().slice(0, 10) + ".db");
    if (!fs.existsSync(today)) copyDb(today);
    fs.readdirSync(BACKUPS).filter((f) => /^asg-\d{4}-\d\d-\d\d\.db$/.test(f)).sort().slice(0, -14).forEach((f) => fs.unlinkSync(path.join(BACKUPS, f)));
  } catch (e) { console.error("Upkeep failed:", e.message); }
}
const copyDb = (to) => db.prepare("vacuum into ?").run(to);

/* ---------- http ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif", ".ico": "image/x-icon", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".woff2": "font/woff2" };
function body(req, max) {
  return new Promise((ok, no) => {
    const parts = []; let size = 0;
    req.on("data", (d) => { size += d.length; if (size <= max) parts.push(d); });    // read on, so the browser gets the answer
    req.on("end", () => (size > max ? no(new Bad(413, "Too large")) : ok(Buffer.concat(parts))));
    req.on("error", no);
  });
}
function json(res, status, data, headers) {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers });
  res.end(JSON.stringify(data));
}
async function api(req, res, name) {
  if (name === "health") { db.prepare("select 1").get(); return json(res, 200, { ok: true }); }
  if (req.method === "GET" && name === "session") return json(res, 200, { user: isAdmin(req) ? { email: EMAIL } : null });
  if (req.method === "GET" && name === "backup") {
    if (!isAdmin(req)) throw new Bad(401, "Please sign in");
    const tmp = path.join(BACKUPS, "tmp-" + crypto.randomUUID() + ".db");
    try {
      copyDb(tmp); const data = fs.readFileSync(tmp);
      res.writeHead(200, { "Content-Type": "application/octet-stream", "Cache-Control": "no-store", "Content-Disposition": `attachment; filename="asg-${new Date().toISOString().slice(0, 10)}.db"` });
      return res.end(data);
    } finally { fs.rmSync(tmp, { force: true }); }
  }
  // Another website cannot send this header without permission, which it never gets.
  if (req.method !== "POST" || req.headers["x-asg"] !== "1") throw new Bad(405, "Not allowed");
  if (name === "upload") {
    if (!isAdmin(req)) throw new Bad(401, "Please sign in");
    const data = await body(req, 4 * 1024 * 1024), type = imageType(data);
    if (!type) throw new Bad(400, "Use a PNG, JPG, WEBP or GIF photo");
    const file = Date.now() + "-" + crypto.randomBytes(6).toString("hex") + "." + type;
    fs.writeFileSync(path.join(UPLOADS, file), data);
    return json(res, 200, { path: "products/" + file });
  }
  let q; try { q = JSON.parse(await body(req, 1e5)); } catch (e) { throw e.status ? e : new Bad(400, "Bad request"); }
  if (!q || typeof q !== "object") throw new Bad(400, "Bad request");
  if (name === "login") {
    if (!LOGIN_OK) throw new Bad(503, "Login is not set up. Set ADMIN_EMAIL and an ADMIN_PASSWORD of at least 8 characters in Coolify, then redeploy.");
    if (used("login " + ip(req), 10, 15, false)) throw new Bad(429, "Too many attempts. Try again in 15 minutes.");
    const good = [same(String(q.email || "").trim().toLowerCase(), EMAIL), same(String(q.password || ""), PASSWORD)].every(Boolean);
    if (!good) { used("login " + ip(req), 10, 15); throw new Bad(401, "Wrong email or password"); }
    const token = crypto.randomBytes(32).toString("base64url");
    db.prepare("insert into sessions values (?,?,?)").run(sha(token), LOGIN, Date.now() + 7 * 864e5);
    return json(res, 200, { user: { email: EMAIL } }, { "Set-Cookie": setCookie(req, token, 7 * 86400) });
  }
  if (name === "logout") {
    db.prepare("delete from sessions where token = ?").run(sha(cookie(req) || ""));
    return json(res, 200, {}, { "Set-Cookie": setCookie(req, "", 0) });
  }
  if (name === "query") {
    const admin = isAdmin(req);
    if (!admin && q.op === "insert" && used("form " + ip(req), 20, 10)) throw new Bad(429, "Too many messages");
    return json(res, 200, query(q, admin));
  }
  throw new Bad(404, "Not found");
}

const cache = new Map();
function sendFile(req, res, file, status, maxAge) {
  let st; try { st = fs.statSync(file); } catch { return false; }
  if (!st.isFile()) return false;
  const ext = path.extname(file).toLowerCase(), type = TYPES[ext]; if (!type) return false;
  const text = [".html", ".css", ".js", ".svg", ".txt", ".xml"].includes(ext);
  let hit = cache.get(file);
  if (!hit) {
    let data = fs.readFileSync(file);
    if (ext === ".html") data = Buffer.from(String(data)
      .replace(/https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/[^"]+/, "/js/own-client.js"));
    hit = { data, tag: '"' + sha(data).slice(0, 20) + '"', gz: text ? zlib.gzipSync(data) : null };
    if (!file.startsWith(UPLOADS)) cache.set(file, hit);
  }
  const head = { "Content-Type": type, ETag: hit.tag, "Cache-Control": maxAge ? "public, max-age=" + maxAge : "no-cache" };
  if (text) head.Vary = "Accept-Encoding";
  if (status === 200 && req.headers["if-none-match"] === hit.tag) { res.writeHead(304, head); res.end(); return true; }
  const gz = hit.gz && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
  if (gz) head["Content-Encoding"] = "gzip";
  const out = gz ? hit.gz : hit.data; head["Content-Length"] = out.length;
  res.writeHead(status, head); res.end(req.method === "HEAD" ? undefined : out);
  return true;
}
function page(req, res, url) {
  if (req.method !== "GET" && req.method !== "HEAD") throw new Bad(405, "Not allowed");
  let p; try { p = decodeURIComponent(url.pathname); } catch { p = "/"; }
  if (p === "/js/own-client.js") return sendFile(req, res, path.join(__dirname, "own-client.js"), 200, 0);
  if (p.startsWith(PHOTO_URL)) {
    const m = /^products\/([\w.-]+)$/.exec(p.slice(PHOTO_URL.length));
    if (m && sendFile(req, res, path.join(UPLOADS, path.basename(m[1])), 200, 31536000)) return;
  } else if (/^\/(css|js|assets)\/[\w./-]+$/.test(p) && !p.includes("..")) {
    if (sendFile(req, res, path.join(ROOT, p), 200, p.startsWith("/assets/") ? 86400 : 0)) return;
  } else if (p === "/robots.txt" || p === "/sitemap.xml") {
    if (sendFile(req, res, path.join(ROOT, p), 200, 0)) return;
  } else if (/^\/blog(\/|$)/.test(p)) {
    const m = /^\/blog(?:\/([a-z0-9-]*))?(\.html)?\/?$/.exec(p), name = m && (m[1] || "index"), clean = name === "index" ? "/blog" : "/blog/" + name;
    if (m && fs.existsSync(path.join(ROOT, "blog", name + ".html"))) {
      if (p !== clean) { res.writeHead(308, { Location: clean + url.search }); return res.end(); }
      return sendFile(req, res, path.join(ROOT, "blog", name + ".html"), 200, 0);
    }
  } else {
    const m = /^\/([a-z]*)(\.html)?\/?$/.exec(p);
    if (m) {
      const name = m[1] || "index", clean = name === "index" ? "/" : "/" + name;
      if (fs.existsSync(path.join(ROOT, name + ".html"))) {
        if (p !== clean) { res.writeHead(308, { Location: clean + url.search }); return res.end(); }
        return sendFile(req, res, path.join(ROOT, name + ".html"), 200, 0);
      }
    }
  }
  res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
  res.end('<!doctype html><meta name="viewport" content="width=device-width"><title>Page not found</title><body style="font:18px system-ui;padding:12vh 24px;text-align:center"><h1>Page not found</h1><p><a href="/">Go to the home page</a></p>');
}
const server = http.createServer(async (req, res) => {
  try {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "SAMEORIGIN");
    const host = String(req.headers.host || "").toLowerCase();
    if (host === "www." + new URL(SITE).host) { res.writeHead(308, { Location: SITE + (/^\/(?!\/)/.test(req.url) ? req.url : "/") }); return res.end(); }
    const url = new URL(req.url.replace(/^\/+/, "/"), "http://x");
    if (url.pathname.startsWith("/api/")) await api(req, res, url.pathname.slice(5)); else page(req, res, url);
  } catch (e) {
    if (!e.status) console.error(e);
    if (res.headersSent) res.destroy(); else json(res, e.status || 500, { error: e.status ? e.message : "Something went wrong" });
  }
});
tidy(); setInterval(tidy, 36e5).unref();
server.listen(PORT, () => console.log("Listening on " + PORT));
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => { server.close(() => { db.close(); process.exit(0); }); server.closeIdleConnections(); setTimeout(() => process.exit(0), 5000).unref(); });
