/* Simple Cook: zero-dependency static server for Railway.
   Serves the site, answers /health, and only exposes public front-end files. */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const ROOT = path.resolve(__dirname, "..");
const PORT = Number(process.env.PORT) || 3000;

const TYPES = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2",
  ".mp4": "video/mp4", ".webm": "video/webm", ".txt": "text/plain; charset=utf-8",
};
const COMPRESS = new Set([".html", ".js", ".css", ".json", ".svg", ".txt"]);
// Never publish server code, package files, docs or dotfiles.
const BLOCKED_TOP = new Set(["server", "node_modules", "docs", "tests", "tools", "scripts", "package.json", "package-lock.json", "railway.json", "readme.md"]);

const SEC = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "SAMEORIGIN",
  "Permissions-Policy": "camera=(self), geolocation=(self), microphone=(self)",
};

function send(res, code, body, headers) {
  res.writeHead(code, Object.assign({}, SEC, headers));
  res.end(body);
}

function resolveFile(urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split("?")[0].split("#")[0]); } catch (e) { return null; }
  if (p.includes("\0")) return null;
  if (p === "/" || p === "") p = "/index.html";
  const abs = path.resolve(ROOT, "." + path.posix.normalize(p));
  if (abs !== ROOT && !abs.startsWith(ROOT + path.sep)) return null;
  const rel = path.relative(ROOT, abs).split(path.sep);
  if (rel.some((s) => s.startsWith(".")) || BLOCKED_TOP.has(rel[0].toLowerCase())) return null;
  return abs;
}

const server = http.createServer((req, res) => {
  if (req.url === "/health" || req.url === "/healthz") {
    return send(res, 200, JSON.stringify({ ok: true, uptime: Math.round(process.uptime()) }), { "Content-Type": "application/json" });
  }
  if (req.method !== "GET" && req.method !== "HEAD") return send(res, 405, "Method Not Allowed", { Allow: "GET, HEAD" });

  const file = resolveFile(req.url);
  if (!file) return send(res, 404, "Not found", { "Content-Type": "text/plain" });

  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) return send(res, 404, "Not found", { "Content-Type": "text/plain" });
    const ext = path.extname(file).toLowerCase();
    const type = TYPES[ext];
    if (!type) return send(res, 404, "Not found", { "Content-Type": "text/plain" });

    const headers = {
      "Content-Type": type,
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600",
      "Last-Modified": st.mtime.toUTCString(),
      Vary: "Accept-Encoding",
    };
    if (req.method === "HEAD") { headers["Content-Length"] = st.size; return send(res, 200, null, headers); }

    const gz = COMPRESS.has(ext) && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
    if (gz) headers["Content-Encoding"] = "gzip";
    res.writeHead(200, Object.assign({}, SEC, headers));
    const stream = fs.createReadStream(file);
    stream.on("error", () => res.destroy());
    (gz ? stream.pipe(zlib.createGzip()) : stream).pipe(res);
  });
});

server.listen(PORT, "0.0.0.0", () => console.log("Simple Cook listening on " + PORT));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
