import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { preparar, TOKEN } from "./falso.js";

const PAGINAS = [
  [null, ["/", "/reservar", "/cuenta/login", "/cuenta/registro", "/cuenta/recuperar", "/aviso-legal", "/privacidad", "/terminos", "/no-existe", `/cancelar?token=${TOKEN}`, "/admin/login"]],
  ["cliente", ["/cuenta"]],
  ["admin", ["/admin", "/admin/agenda", "/admin/citas", "/admin/citas/nueva", "/admin/pacientes", "/admin/pacientes/p1", "/admin/ingresos", "/admin/ajustes"]],
];

for (const [rol, rutas] of PAGINAS) {
  for (const ruta of rutas) {
    test(`WCAG 2.2 AA y sin desbordes: ${ruta.split("?")[0]}`, async ({ page }) => {
      await preparar(page, { rol });
      await page.goto(ruta);
      await page.waitForTimeout(1200);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"])
        .analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html.slice(0, 120)).join(" | ")}`)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });
  }
}

test("con el teclado se puede saltar el menú", async ({ page }) => {
  await preparar(page);
  await page.goto("/privacidad");
  await page.waitForTimeout(500);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("main")).toBeFocused();
});
