import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { sha256 } from "../../src/lib/reto.js";
import { preparar, TOKEN } from "./falso.js";

test("la portada y los textos legales llegan ya escritos en el HTML", async ({ request }) => {
  for (const [ruta, texto] of [["/", "movimiento"], ["/privacidad", "Responsable del tratamiento"], ["/aviso-legal", "titular"], ["/terminos", "Proceso de reserva"]]) {
    const r = await request.get(ruta);
    expect(r.status(), ruta).toBe(200);
    expect(await r.text(), ruta).toContain(texto);
  }
});

test("cada página pública tiene su título, descripción y dirección canónica", async ({ request }) => {
  const vistos = new Set();
  for (const ruta of ["/", "/reservar", "/aviso-legal", "/privacidad", "/terminos"]) {
    const html = await (await request.get(ruta)).text();
    const titulo = /<title>(.+?)<\/title>/.exec(html)[1];
    const descripcion = /name="description" content="(.+?)"/.exec(html)[1];
    expect(vistos.has(titulo) || vistos.has(descripcion), ruta).toBe(false);
    vistos.add(titulo).add(descripcion);
    expect(html).toContain(`rel="canonical" href="https://issifiss.vercel.app${ruta}"`);
    expect(html).toContain('name="robots" content="index');
    expect(html).not.toContain("__IMAGEN__");
  }
});

test("lo privado no se indexa y lo que no existe da 404", async ({ request }) => {
  for (const ruta of ["/admin", "/admin/citas", "/cuenta", "/cuenta/login", `/cancelar?token=${TOKEN}`]) {
    const r = await request.get(ruta);
    expect(r.status(), ruta).toBe(200);
    expect(r.headers()["x-robots-tag"], ruta).toContain("noindex");
    expect(r.headers()["cache-control"], ruta).toBe("no-store");
  }
  for (const ruta of ["/no-existe", "/assets/viejo-abc123.js", "/.env", "/admin.html"]) {
    const r = await request.get(ruta);
    expect(r.status(), ruta).toBe(404);
  }
});

test("robots.txt, mapa del sitio, imagen para compartir y ficha de la clínica", async ({ request }) => {
  expect(await (await request.get("/robots.txt")).text()).toContain("Sitemap: https://issifiss.vercel.app/sitemap.xml");
  const mapa = await (await request.get("/sitemap.xml")).text();
  const rutas = [...mapa.matchAll(/<loc>https:\/\/issifiss\.vercel\.app(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(rutas).toHaveLength(5);
  for (const r of rutas) expect((await request.get(r)).status()).toBe(200);
  expect((await request.get("/compartir.jpg")).headers()["content-type"]).toBe("image/jpeg");
  const ficha = JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(await (await request.get("/")).text())[1]);
  expect(ficha["@type"]).toBe("Physiotherapy");
  expect(ficha).not.toHaveProperty("aggregateRating");
});

test("cabeceras de seguridad", async ({ request }) => {
  const h = (await request.get("/")).headers();
  expect(h["content-security-policy"]).toContain("script-src 'self';");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["x-frame-options"]).toBe("DENY");
});

test("las páginas ya pintadas se activan sin errores y cambian de título al navegar", async ({ page }) => {
  const consola = [];
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && !/WebSocket|GPU|GL/.test(m.text()) && consola.push(m.text()));
  const { errores } = await preparar(page);
  for (const ruta of ["/", "/privacidad", "/aviso-legal", "/terminos"]) {
    await page.goto(ruta);
    await page.waitForTimeout(800);
  }
  await page.goto("/");
  await page.getByRole("link", { name: "Reservar cita" }).first().click();
  await expect(page).toHaveTitle(/Reservar cita/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/reservar$/);
  await page.goto("/no-existe");
  await expect(page.getByRole("heading", { name: "Esta página no existe" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  expect(errores).toEqual([]);
  expect(consola.filter((t) => !t.includes("404"))).toEqual([]);
});

test("no se conecta con terceros sin permiso", async ({ page }) => {
  const fuera = [];
  page.on("request", (r) => !/localhost|supabase\.test|^data:|^blob:/.test(r.url()) && fuera.push(r.url()));
  await preparar(page);
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1000);
  expect(fuera).toEqual([]);
  expect(await page.context().cookies()).toEqual([]);
});

test("reservar de principio a fin, en hora de Madrid", async ({ page }) => {
  const { peticiones } = await preparar(page);
  await page.goto("/reservar");
  await page.getByRole("button", { name: /Fisioterapia Deportiva/ }).click();
  await page.locator("button:has(span.tabular-nums)").filter({ hasText: "14" }).click();
  await expect(page.getByRole("button", { name: "10:00, ocupada" })).toBeDisabled();
  await page.getByRole("button", { name: "11:00", exact: true }).click();
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
  await expect(page.getByRole("alert").first()).toBeVisible();
  expect(peticiones.some((p) => p.metodo === "POST" && p.ruta.includes("crear-cita"))).toBe(false);
  await page.getByLabel("Nombre completo").fill("Ana Pérez");
  await page.getByLabel("Teléfono").fill("600 000 000");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
  await expect.poll(() => peticiones.filter((p) => p.metodo === "POST" && p.ruta.includes("crear-cita")).length).toBe(1);
  const { cuerpo } = peticiones.find((p) => p.metodo === "POST" && p.ruta.includes("crear-cita"));
  expect(cuerpo.fecha_hora_inicio).toBe("2027-01-14T10:00:00.000Z");
  expect(cuerpo.consentimiento_rgpd).toBe(true);
  expect(cuerpo.prueba.reto).toBe("1.prueba.firma");
  expect(Math.clz32(sha256(`${cuerpo.prueba.reto}:${cuerpo.prueba.n}`)[0])).toBeGreaterThanOrEqual(8);
  expect(cuerpo.web).toBeUndefined();
  expect(JSON.stringify(cuerpo)).not.toContain("precio");
});

test("si no se sabe qué está ocupado, no se ofrecen horas", async ({ page }) => {
  await preparar(page, { caido: ["franjas_ocupadas"] });
  await page.goto("/reservar");
  await page.getByRole("button", { name: /Fisioterapia Deportiva/ }).click();
  await page.locator("button:has(span.tabular-nums)").filter({ hasText: "14" }).click();
  await expect(page.getByText("No hemos podido cargar las horas")).toBeVisible();
  await expect(page.getByRole("button", { name: "11:00", exact: true })).toHaveCount(0);
});

test("enlace de la cita: cancelar pide confirmación y un enlace falso no enseña nada", async ({ page }) => {
  const { bd } = await preparar(page);
  await page.goto(`/cancelar?token=${TOKEN}`);
  await expect(page.getByText(/14 de enero.*10:00/)).toBeVisible();
  await page.goto("/cancelar?token=otro");
  await expect(page.getByText(/No se ha encontrado/)).toBeVisible();
  expect(bd.citas.find((c) => c.token_cancelacion === TOKEN).estado).toBe("pendiente");
});

async function hastaElCodigo(page) {
  const { peticiones } = await preparar(page, { correo: true });
  await page.goto("/reservar");
  await page.getByRole("button", { name: /Fisioterapia Deportiva/ }).click();
  await page.locator("button:has(span.tabular-nums)").filter({ hasText: "14" }).click();
  await page.getByRole("button", { name: "11:00", exact: true }).click();
  await page.getByLabel("Nombre completo").fill("Marta Ruiz");
  await page.getByLabel("Teléfono").fill("600 000 000");
  await page.getByRole("checkbox").check();
  await expect.poll(() => peticiones.some((p) => p.metodo === "GET" && p.ruta.includes("crear-cita"))).toBe(true);
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
  await expect(page.getByText("Escribe tu email: te enviaremos un código")).toBeVisible();
  await page.getByLabel("Email").fill("marta@ejemplo.com");
  await page.getByLabel("Crea una contraseña").fill("correcta1");
  await page.getByRole("button", { name: "Confirmar reserva" }).click();
  await expect(page.getByRole("heading", { name: "Mira tu correo" })).toBeVisible();
  return peticiones;
}

test("con el correo en marcha: código mal, código bien y cuenta creada a la vez", async ({ page }) => {
  const peticiones = await hastaElCodigo(page);
  const envios = () => peticiones.filter((p) => p.metodo === "POST" && p.ruta.includes("crear-cita"));
  expect(JSON.stringify(envios()[0].cuerpo)).not.toContain("correcta1");
  await expect(page.getByLabel("Código de 6 cifras")).toBeFocused();
  await page.keyboard.type("11 11-11x");
  await expect(page.getByRole("alert")).toContainText("Te quedan 4 intentos");
  await page.keyboard.type("123456");
  await expect(page.getByRole("heading", { name: "Solicitud enviada" })).toBeVisible();
  await expect(page.getByText("También hemos creado tu cuenta")).toBeVisible();
  expect(envios().at(-1).cuerpo).toEqual({ verificacion: "v1", contrasena: "correcta1", codigo: "123456" });
  expect(peticiones.some((p) => p.ruta.includes("/signup"))).toBe(false);
});

test("código caducado: se vuelve a elegir la hora sin perder los datos", async ({ page }) => {
  await hastaElCodigo(page);
  await page.getByLabel("Código de 6 cifras").fill("000000");
  await page.getByRole("button", { name: "Elegir hora" }).click();
  await page.getByRole("button", { name: "12:00", exact: true }).click();
  await expect(page.getByLabel("Nombre completo")).toHaveValue("Marta Ruiz");
});

test("la pantalla del código es accesible", async ({ page }) => {
  await hastaElCodigo(page);
  await page.waitForTimeout(700);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => v.id)).toEqual([]);
  await page.screenshot({ path: `test-results/codigo-${test.info().project.name}.png` });
});

test("iniciar sesión a mitad de la reserva no borra lo elegido", async ({ page }) => {
  await preparar(page);
  await page.goto("/reservar");
  await page.getByRole("button", { name: /Fisioterapia Deportiva/ }).click();
  await page.locator("button:has(span.tabular-nums)").filter({ hasText: "14" }).click();
  await page.getByRole("button", { name: "11:00", exact: true }).click();
  await page.getByRole("button", { name: "Inicia sesión para reservar" }).click();
  await page.locator('input[type="email"]').first().fill("ana@ejemplo.com");
  await page.locator('input[type="password"]').first().fill("correcta1");
  await page.keyboard.press("Enter");
  await expect(page.getByText(/Reservando como/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tus datos" })).toBeVisible();
});
