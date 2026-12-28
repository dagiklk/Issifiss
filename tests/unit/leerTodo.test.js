import test from "node:test";
import assert from "node:assert/strict";
import { leerTodo } from "../../src/lib/leerTodo.js";

// Imita la API: nunca devuelve más de "maximo" filas, pida lo que pida.
function api(total, { maximo = 1000, conTotal = true } = {}) {
  const filas = Array.from({ length: total }, (_, i) => i);
  let peticiones = 0;
  const crear = () => ({
    range: async (a, b) => {
      peticiones++;
      return { data: filas.slice(a, Math.min(b + 1, a + maximo)), error: null, count: conTotal ? total : null };
    },
  });
  return { crear, peticiones: () => peticiones };
}

for (const total of [0, 1, 999, 1000, 1001, 2500]) {
  test(`lee las ${total} filas, sin repetir ni perder ninguna`, async () => {
    const { data } = await leerTodo(api(total).crear);
    assert.equal(data.length, total);
    assert.equal(new Set(data).size, total);
  });
}

test("funciona aunque el servidor limite a menos de lo pedido", async () => {
  assert.equal((await leerTodo(api(1300, { maximo: 500 }).crear)).data.length, 1300);
});

test("no hace peticiones de más y devuelve los errores", async () => {
  const a = api(40);
  await leerTodo(a.crear);
  assert.equal(a.peticiones(), 1);
  const fallo = await leerTodo(() => ({ range: async () => ({ data: null, error: { code: "x" } }) }));
  assert.equal(fallo.error.code, "x");
});
