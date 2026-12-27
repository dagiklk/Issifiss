// Tras "vite build": deja la portada ya pintada en dist/index.html y guarda la
// página vacía en dist/app.html, que es la que Vercel sirve para el resto de
// rutas (ver "rewrites" en vercel.json).
import { readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { build } from "vite";

const SSR = "node_modules/.portada";
await build({ logLevel: "error", build: { ssr: "src/entry-server.jsx", outDir: SSR, emptyOutDir: true, copyPublicDir: false } });
const { render } = await import(new URL(`../${SSR}/entry-server.js`, import.meta.url));

const plantilla = readFileSync("dist/index.html", "utf8");
renameSync("dist/index.html", "dist/app.html");
const html = render("/");
const foto = html.match(/src="(\/assets\/isaac-recorte[^"]+)"/)?.[1];
const letra = readdirSync("dist/assets").find((f) => /^onest-latin-wght-normal.*woff2$/.test(f));
if (!foto || !letra || !html.includes("movimiento")) throw new Error("La portada no se ha renderizado bien");
const precarga =
  `<link rel="preload" as="image" href="${foto}" fetchpriority="high" />` +
  `<link rel="preload" as="font" type="font/woff2" href="/assets/${letra}" crossorigin />`;
writeFileSync("dist/index.html", plantilla.replace("</head>", `${precarga}</head>`).replace('<div id="root"></div>', () => `<div id="root">${html}</div>`));
rmSync(SSR, { recursive: true, force: true });
console.log(`portada renderizada: ${(html.length / 1024).toFixed(0)} KB`);
