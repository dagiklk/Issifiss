import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { datos, preparar } from "./falso.js";

test("sin sesión no se entra a lo privado ni se piden datos", async ({ page }) => {
  const { peticiones } = await preparar(page);
  for (const ruta of ["/admin", "/admin/pacientes", "/admin/ingresos"]) {
    await page.goto(ruta);
    await expect(page).toHaveURL(/\/admin\/login$/);
  }
  await page.goto("/cuenta");
  await expect(page).toHaveURL(/\/cuenta\/login$/);
  expect(peticiones.filter((p) => /pacientes|\/citas|facturas/.test(p.ruta))).toEqual([]);
});

test("un paciente no entra al panel", async ({ page }) => {
  const { peticiones } = await preparar(page, { rol: "cliente" });
  await page.goto("/admin/pacientes");
  await expect(page).not.toHaveURL(/pacientes/);
  expect(peticiones.filter((p) => p.ruta.endsWith("/facturas"))).toEqual([]);
});

test("entrar y salir: contraseña mala, buena y cierre de sesión", async ({ page }) => {
  await preparar(page);
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("fisio@ejemplo.com");
  await page.getByLabel("Contraseña").fill("mala");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("alert")).toHaveText("Email o contraseña incorrectos");
  await page.getByLabel("Contraseña").fill("correcta1");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin(\/panel)?$/);
  await page.goto("/admin/ajustes");
  await page.getByRole("button", { name: "Cerrar sesión" }).last().click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.includes("auth-token")))).toEqual([]);
  await page.goBack();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("si falla la conexión al entrar, no dice que la contraseña está mal", async ({ page }) => {
  await preparar(page, { caido: ["/auth/v1/token"] });
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill("fisio@ejemplo.com");
  await page.getByLabel("Contraseña").fill("correcta1");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("alert")).toContainText("No hemos podido conectar", { timeout: 20_000 });
});

test("con más de 1.000 citas, las nuevas siguen apareciendo", async ({ page }) => {
  const bd = datos();
  const base = Date.parse("2024-01-01T09:00:00Z");
  for (let i = 0; i < 1500; i++) {
    const inicio = new Date(base + i * 7 * 3600_000).toISOString();
    bd.citas.push({ ...bd.citas[0], id: `v${i}`, token_cancelacion: `v${i}`, fecha_hora_inicio: inicio, fecha_hora_fin: new Date(Date.parse(inicio) + 1200_000).toISOString() });
  }
  await preparar(page, { rol: "admin", bd });
  await page.goto("/admin/citas");
  await expect(page.locator("main button").filter({ hasText: "Pablo Serrano" })).toBeVisible();
  await expect(page.locator("main button").filter({ hasText: "Pablo Serrano" })).toContainText("11:00");
});

test("la agenda enseña las citas que no empiezan en punto ni a y media", async ({ page }) => {
  await preparar(page, { rol: "admin" });
  await page.goto("/admin/agenda");
  await expect(page.locator("main button").filter({ hasText: "Sara Castro" }).first()).toContainText("10:20");
});

test("confirmar una cita pendiente", async ({ page }) => {
  const { bd, peticiones } = await preparar(page, { rol: "admin" });
  await page.goto("/admin/citas");
  await page.getByRole("tab", { name: /Próximas/ }).click();
  await page.locator("main button").filter({ hasText: "Marta" }).click();
  await page.getByRole("button", { name: "Confirmar cita" }).click();
  await expect.poll(() => bd.citas.find((c) => c.id === "c3").estado).toBe("confirmada");
  await expect.poll(() => peticiones.some((p) => p.ruta.includes("notificar-confirmacion"))).toBe(true);
});

test("factura: se genera, se descarga y se puede volver a descargar tras recargar", async ({ page }) => {
  const { bd } = await preparar(page, { rol: "admin" });
  await page.goto("/admin/citas");
  await page.locator("main button").filter({ hasText: "Pablo" }).click();
  await page.getByRole("button", { name: "Marcar como completada" }).click();
  await page.getByRole("button", { name: "Generar factura" }).click();
  await page.getByLabel("DNI/NIF del cliente").fill("00000000t");
  await page.getByRole("button", { name: "Bizum" }).click();
  await page.getByRole("button", { name: "Generar factura" }).click();
  await expect.poll(() => bd.facturas.length).toBe(1);
  const bajar = async (boton) => {
    const [d] = await Promise.all([page.waitForEvent("download"), boton.click()]);
    return { nombre: d.suggestedFilename(), pdf: await readFile(await d.path(), "latin1") };
  };
  const una = await bajar(page.getByRole("button", { name: "Descargar", exact: true }));
  expect(una.nombre).toBe("Factura_2027-001.pdf");
  expect(una.pdf.startsWith("%PDF")).toBe(true);
  await page.goto("/admin/ingresos");
  const otra = await bajar(page.getByLabel("Descargar factura 2027-001"));
  expect(otra.pdf.length).toBe(una.pdf.length);
  expect(bd.facturas).toHaveLength(1);
});

test("sin datos de facturación avisa en lugar de hacer una factura incompleta", async ({ page }) => {
  const bd = datos();
  bd.datos_facturacion = [];
  bd.facturas = [{ id: "f1", numero: "2027-001", cita_id: "c1", paciente_id: "p1", fecha: "2027-01-12", concepto: "Vendaje", importe: 10, forma_pago: "bizum", nombre_cliente: "Sara Castro", dni_cliente: "00000000T" }];
  await preparar(page, { rol: "admin", bd });
  await page.goto("/admin/ingresos");
  await page.getByLabel("Descargar factura 2027-001").click();
  await expect(page.getByText("Faltan tus datos de facturación")).toBeVisible();
  await page.goto("/admin/ajustes");
  for (const [campo, valor] of [["Nombre completo", "Fisio"], ["Profesión", "Fisioterapeuta"], ["NIF", "00000000T"], ["Nº de colegiado", "1"], ["Dirección", "Calle Falsa 1"]]) await page.getByLabel(campo, { exact: true }).fill(valor);
  await page.locator("form").getByRole("button", { name: "Guardar" }).click();
  await expect.poll(() => bd.datos_facturacion[0]?.nif).toBe("00000000T");
});

test("si la base de datos no responde, el panel avisa", async ({ page }) => {
  await preparar(page, { rol: "admin", caido: ["/rest/v1/citas"] });
  await page.goto("/admin");
  await expect(page.getByText("No se pudieron cargar los datos del panel").first()).toBeVisible();
});

test("tras publicar una versión nueva, una pestaña vieja no se queda en blanco", async ({ page }) => {
  await preparar(page, { rol: "admin" });
  await page.goto("/admin");
  await expect(page.getByRole("heading").first()).toBeVisible();
  await page.route("**/assets/Agenda-*.js", (r) => r.fulfill({ status: 404, body: "" }));
  await page.locator('a[href="/admin/agenda"]:visible').first().click();
  await expect(page.getByRole("heading", { name: "Algo ha fallado" })).toBeVisible({ timeout: 15_000 });
});

test("solicitudes en masa desde la misma conexión: se avisa y se cancelan juntas", async ({ page }) => {
  const bd = datos();
  for (let i = 0; i < 5; i++) {
    bd.pacientes.push({ ...bd.pacientes[0], id: `f${i}`, nombre: `Falso ${i}`, telefono: "611111111" });
    bd.citas.push({ ...bd.citas[2], id: `f${i}`, paciente_id: `f${i}`, token_cancelacion: `f${i}`, origen: "misma", fecha_hora_inicio: `2027-01-1${3 + i}T15:00:00.000Z`, fecha_hora_fin: `2027-01-1${3 + i}T16:00:00.000Z` });
  }
  await preparar(page, { rol: "admin", bd });
  await page.goto("/admin/citas");
  await expect(page.getByText("5 solicitudes sin confirmar vienen de la misma conexión.")).toBeVisible();
  await page.getByRole("button", { name: "Revisar" }).click();
  await page.getByRole("button", { name: "Marcar todas" }).click();
  await page.getByRole("checkbox", { name: /Falso 0/ }).uncheck();
  await page.getByRole("button", { name: "Cancelar 4" }).click();
  await expect.poll(() => bd.citas.filter((c) => c.estado === "cancelada").length).toBe(4);
  expect(bd.citas.find((c) => c.id === "f0").estado).toBe("pendiente");
  expect(bd.citas.find((c) => c.id === "c3").estado).toBe("pendiente");
  await expect(page.getByText(/vienen de la misma conexión/)).toHaveCount(0);
});
