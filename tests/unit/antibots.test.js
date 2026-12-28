import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { resolver, sha256 } from "../../src/lib/reto.js";
import { comprobarReto, crearReto, DIFICULTAD } from "../../supabase/functions/_shared/reto.ts";
import { dominioRecibeCorreo, emailCanonico, esDesechable, redDe, telefonoCanonico } from "../../supabase/functions/_shared/contacto.ts";
import { gruposSospechosos } from "../../src/lib/clinicData.js";

const hex = (h) => [...h].map((x) => x.toString(16).padStart(8, "0")).join("");

test("el SHA-256 propio da lo mismo que el oficial", () => {
  for (const t of ["", "abc", "ñ€", "x".repeat(55), "x".repeat(56), "x".repeat(64), "y".repeat(300)]) assert.equal(hex(sha256(t)), createHash("sha256").update(t).digest("hex"));
});

test("un reto resuelto por el navegador lo acepta el servidor", async () => {
  const reto = await crearReto("s");
  const p = await resolver(reto, DIFICULTAD);
  assert.equal(await comprobarReto(p, "s"), reto.split(".")[1]);
  // No vale: otro servidor, sin resolver, retocado, caducado, del futuro o basura.
  assert.equal(await comprobarReto(p, "otro"), null);
  assert.equal(await comprobarReto({ reto, n: p.n + 1 }, "s"), null);
  assert.equal(await comprobarReto({ reto: reto.replace(/^\d/, "9"), n: p.n }, "s"), null);
  assert.equal(await comprobarReto(p, "s", Date.now() + 31 * 60_000), null);
  assert.equal(await comprobarReto(p, "s", Date.now() - 60_000), null);
  for (const x of [undefined, null, {}, "x", { reto, n: "1" }, { reto: {}, n: 1 }, { reto: "a.b", n: 1 }, { reto, n: -1 }, { reto, n: 1.5 }]) assert.equal(await comprobarReto(x, "s"), null);
});

test("el mismo contacto escrito de otra forma cuenta como el mismo", () => {
  assert.equal(emailCanonico("a.n.a+7@gmail.com"), emailCanonico("ana@googlemail.com"));
  assert.notEqual(emailCanonico("a.na@hotmail.com"), emailCanonico("ana@hotmail.com"));
  assert.equal(telefonoCanonico("+34 600-00-00-01"), telefonoCanonico("600 000 001"));
});

test("en IPv6 cuenta la red entera; en IPv4, la dirección", () => {
  assert.equal(redDe("2001:db8:1:2:aaaa::1"), redDe("2001:0db8:0001:0002:ffff:1:2:3"));
  assert.notEqual(redDe("2001:db8:1:2::1"), redDe("2001:db8:1:3::1"));
  assert.equal(redDe("2001:db8::1"), "2001:db8:0:0::/64");
  assert.equal(redDe("::ffff:80.1.2.3"), "80.1.2.3");
  assert.equal(redDe("80.1.2.3"), "80.1.2.3");
});

test("emails: desechables, dominios inventados y fallos de red", async () => {
  assert.ok(esDesechable("a@yopmail.com") && esDesechable("a@x.mailinator.com"));
  assert.ok(!esDesechable("a@gmail.com") && !esDesechable("a@notyopmail.com"));
  const dns = (mx, a = { Status: 0 }) => async (u) => Response.json(u.includes("type=MX") ? mx : a);
  assert.equal(await dominioRecibeCorreo("a@x.es", dns({ Status: 3 })), false);
  assert.equal(await dominioRecibeCorreo("a@x.es", dns({ Status: 0, Answer: [{ type: 15, data: "0 ." }] })), false);
  assert.equal(await dominioRecibeCorreo("a@x.es", dns({ Status: 0 })), false);
  assert.equal(await dominioRecibeCorreo("a@x.es", dns({ Status: 0, Answer: [{ type: 15, data: "10 mx.x.es." }] })), true);
  assert.equal(await dominioRecibeCorreo("a@x.es", dns({ Status: 0 }, { Status: 0, Answer: [{ type: 1, data: "1.2.3.4" }] })), true);
  assert.equal(await dominioRecibeCorreo("a@x.es", dns({ Status: 2 })), true);
  assert.equal(await dominioRecibeCorreo("a@x.es", async () => { throw new Error("red"); }), true);
  let pedida;
  await dominioRecibeCorreo("ana.secreta@x.es", async (u) => ((pedida = u), Response.json({ Status: 3 })));
  assert.ok(!pedida.includes("secreta"));
});

test("aviso del panel: solo pendientes, futuras y a partir de tres", () => {
  const c = (id, origen, estado = "pendiente", fecha = "2099-01-01") => ({ id, origen, estado, fecha, horaFin: "10:00" });
  const g = gruposSospechosos([c(1, "a"), c(2, "a"), c(3, "a"), c(4, "a", "confirmada"), c(5, "b"), c(6, "b"), c(7, null), c(8, null), c(9, null), c(10, "b", "pendiente", "2020-01-01")]);
  assert.deepEqual(g.map((x) => x.map((y) => y.id)), [[1, 2, 3]]);
});
