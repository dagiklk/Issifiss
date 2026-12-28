// Sirve "dist" aplicando vercel.json (rutas, cabeceras y 404), para probar en
// local lo mismo que verá la gente. Uso: node scripts/servir.mjs [puerto]
import { createServer } from "node:http";
import { existsSync, readFileSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";
import { gzipSync } from "node:zlib";

const puerto = Number(process.argv[2] || 4173);
const config = JSON.parse(readFileSync("vercel.json", "utf8"));
const patron = (s) => new RegExp(`^${s.replace(/\/:\w+\*/g, "(?:/.*)?")}$`);
const rutas = config.rewrites.map((r) => [patron(r.source), r.destination]);
const cabeceras = config.headers.map((h) => [patron(h.source), h.headers]);
const TIPOS = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png",
  ".jpg": "image/jpeg", ".mp4": "video/mp4", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8",
};
const API = process.env.VITE_SUPABASE_URL;
const archivo = (ruta) => {
  const f = join("dist", normalize(ruta));
  return f.startsWith("dist") && existsSync(f) && statSync(f).isFile() ? f : null;
};

createServer((req, res) => {
  const ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
  for (const [p, lista] of cabeceras) {
    if (!p.test(ruta)) continue;
    for (const { key, value } of lista) {
      if (key === "Strict-Transport-Security") continue;
      // En local no hay HTTPS, y en los tests la API es otra.
      let v = value.replace("; upgrade-insecure-requests", "");
      if (API) v = v.replace(/https:\/\/\w+\.supabase\.co/, API).replace(/wss:\/\/\w+\.supabase\.co/, API.replace(/^http/, "ws"));
      res.setHeader(key, v);
    }
  }
  const destino = rutas.find(([p]) => p.test(ruta))?.[1];
  let f = archivo(ruta === "/" ? "/index.html" : ruta) ?? (destino && archivo(destino));
  if (!f) {
    res.statusCode = 404;
    f = "dist/404.html";
  }
  let cuerpo = readFileSync(f);
  const ext = extname(f);
  res.setHeader("Content-Type", TIPOS[ext] ?? "application/octet-stream");
  const rango = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range ?? "");
  if (rango && ext === ".mp4") {
    const fin = rango[2] ? Number(rango[2]) : cuerpo.length - 1;
    res.statusCode = 206;
    res.setHeader("Content-Range", `bytes ${rango[1]}-${fin}/${cuerpo.length}`);
    cuerpo = cuerpo.subarray(Number(rango[1]), fin + 1);
  } else if ([".html", ".js", ".css", ".xml", ".txt"].includes(ext) && /gzip/.test(req.headers["accept-encoding"] ?? "")) {
    cuerpo = gzipSync(cuerpo);
    res.setHeader("Content-Encoding", "gzip");
  }
  res.end(cuerpo);
}).listen(puerto, () => console.log(`dist en http://localhost:${puerto}`));
