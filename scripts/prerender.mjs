// Tras "vite build", prepara lo que ven buscadores y vistas previas:
//  - index.html, aviso-legal.html, privacidad.html y terminos.html ya pintados
//  - reservar.html con su propio título y descripción
//  - app.html (vacío, sin indexar) para cuenta, panel y enlaces de cita
//  - 404.html, que Vercel sirve con estado 404 en las rutas que no existen
//  - robots.txt y sitemap.xml
// Qué archivo responde a cada ruta está en "rewrites", en vercel.json.
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite";

const SSR = "node_modules/.portada";
await build({ logLevel: "error", build: { ssr: "src/entry-server.jsx", outDir: SSR, emptyOutDir: true, copyPublicDir: false } });
const { render, etiquetasSeo, PAGINAS_PUBLICAS, SITE_URL, datosEstructurados } = await import(
  new URL(`../${SSR}/entry-server.js`, import.meta.url)
);

const plantilla = readFileSync("dist/index.html", "utf8");
if (!plantilla.includes("<!--seo-->") || !plantilla.includes('<div id="root"></div>')) throw new Error("index.html ha cambiado: faltan las marcas");
const imagen = `${SITE_URL}/compartir.jpg`;
const letra = readdirSync("dist/assets").find((f) => /^onest-latin-wght-normal.*woff2$/.test(f));
if (!letra) throw new Error("No se encuentra la tipografía");
const precargaLetra = `<link rel="preload" as="font" type="font/woff2" href="/assets/${letra}" crossorigin />`;

function pagina(ruta, { contenido = "", extra = "" } = {}) {
  return plantilla
    .replace("<!--seo-->", () => etiquetasSeo(ruta))
    .replaceAll("__IMAGEN__", imagen)
    .replace("</head>", () => `${extra}</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${contenido}</div>`);
}

const portada = await render("/");
const foto = portada.match(/src="(\/assets\/isaac-recorte[^"]+)"/)?.[1];
if (!foto || !portada.includes("movimiento")) throw new Error("La portada no se ha renderizado bien");
const ficha = JSON.stringify(datosEstructurados(SITE_URL, imagen)).replace(/</g, "\\u003c");
writeFileSync(
  "dist/index.html",
  pagina("/", {
    contenido: portada,
    extra: `<link rel="preload" as="image" href="${foto}" fetchpriority="high" />${precargaLetra}<script type="application/ld+json">${ficha}</script>`,
  })
);

for (const ruta of ["/aviso-legal", "/privacidad", "/terminos"]) {
  const contenido = await render(ruta);
  if (!contenido.includes("<h1")) throw new Error(`${ruta} no se ha renderizado bien`);
  writeFileSync(`dist${ruta}.html`, pagina(ruta, { contenido, extra: precargaLetra }));
}
writeFileSync("dist/reservar.html", pagina("/reservar", { extra: precargaLetra }));
writeFileSync("dist/app.html", pagina("/cuenta"));
writeFileSync("dist/404.html", pagina("/404"));

writeFileSync(
  "dist/sitemap.xml",
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${Object.keys(PAGINAS_PUBLICAS)
    .map((r) => `  <url><loc>${SITE_URL}${r}</loc></url>`)
    .join("\n")}\n</urlset>\n`
);
// Las páginas privadas no se bloquean aquí: llevan "noindex", y un buscador
// solo puede leerlo si se le deja entrar.
writeFileSync("dist/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);

rmSync(SSR, { recursive: true, force: true });
console.log(`portada renderizada: ${(portada.length / 1024).toFixed(0)} KB, ${Object.keys(PAGINAS_PUBLICAS).length} páginas públicas`);
