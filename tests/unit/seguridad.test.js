import test from "node:test";
import assert from "node:assert/strict";
import { emailValido, encajaEnFranja, escaparHtml, esUuid, nombreValido, telefonoValido, unaLinea } from "../../supabase/functions/_shared/seguridad.ts";

test("el texto del paciente no puede meter HTML en los correos", () => {
  assert.equal(escaparHtml(`<img src=x onerror="a('b')">&`), "&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;");
  assert.equal(escaparHtml(null), "");
});

test("no se puede inyectar una segunda línea en el asunto", () => {
  assert.equal(unaLinea("Ana\r\nBcc: otro@x.es", 100), "Ana Bcc: otro@x.es");
});

test("nombres: admite los reales y rechaza enlaces", () => {
  for (const n of ["María José Núñez-O'Donnell", "Zoë", "李小龙"]) assert.ok(nombreValido(n), n);
  for (const n of ["", "A", "www.spam.es", "https://x.io", "Gana en casino.com", "<b>x</b>", "a".repeat(121), 7, null, {}]) assert.equal(nombreValido(n), null, String(n));
});

test("emails y teléfonos", () => {
  assert.equal(emailValido(" Ana@Ejemplo.COM "), "ana@ejemplo.com");
  for (const e of ["ana", "a@b", "a@b.es,c@d.es", "a b@c.es", ["a@b.es"], "a@b.es\nBcc:x@y.es"]) assert.equal(emailValido(e), null, String(e));
  assert.equal(telefonoValido("+34 600 00 00 00"), "+34 600 00 00 00");
  for (const t of ["123", "600000000; drop", "6".repeat(40), 600000000]) assert.equal(telefonoValido(t), null, String(t));
});

test("identificadores", () => {
  assert.ok(esUuid("a3606222-e09f-40cd-8633-697268f95872"));
  for (const v of ["1", "a3606222-e09f-40cd-8633-697268f95872' or 1=1", null, {}]) assert.equal(esUuid(v), false);
});

test("solo se aceptan huecos reales de la agenda", () => {
  const franjas = [{ hora_inicio: "09:00:00", hora_fin: "14:00:00" }];
  assert.equal(encajaEnFranja("09:00:00", 60, franjas), true);
  assert.equal(encajaEnFranja("13:00:00", 60, franjas), true);
  for (const h of ["08:00:00", "13:30:00", "09:10:00", "09:00:30", "23:50:00"]) assert.equal(encajaEnFranja(h, 60, franjas), false, h);
  assert.equal(encajaEnFranja("09:00:00", 60, []), false);
});
