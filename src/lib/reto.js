// Resuelve la prueba antibots de crear-cita (ver _shared/reto.ts). Se hace a
// trocitos para no congelar la página: en un móvil normal tarda menos de 1 s.
const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);
const INICIO = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
const W = new Uint32Array(64);

// SHA-256 en JavaScript: crypto.subtle es asíncrono y, para miles de cálculos
// tan cortos, resulta mucho más lento.
export function sha256(texto) {
  const datos = new TextEncoder().encode(texto);
  const bytes = new Uint8Array(((datos.length + 72) >> 6) << 6);
  bytes.set(datos);
  bytes[datos.length] = 0x80;
  const vista = new DataView(bytes.buffer);
  vista.setUint32(bytes.length - 4, datos.length * 8);
  const h = Uint32Array.from(INICIO);
  for (let p = 0; p < bytes.length; p += 64) {
    for (let i = 0; i < 16; i++) W[i] = vista.getUint32(p + i * 4);
    for (let i = 16; i < 64; i++) {
      const x = W[i - 15];
      const y = W[i - 2];
      W[i] = W[i - 16] + W[i - 7] + (((x >>> 7) | (x << 25)) ^ ((x >>> 18) | (x << 14)) ^ (x >>> 3)) + (((y >>> 17) | (y << 15)) ^ ((y >>> 19) | (y << 13)) ^ (y >>> 10));
    }
    let [a, b, c, d, e, f, g, z] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (z + (((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7))) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0;
      const t2 = ((((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10))) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      z = g;
      g = f;
      f = e;
      e = (d + t1) | 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, z].forEach((v, i) => (h[i] += v));
  }
  return h;
}

export async function resolver(reto, dificultad) {
  for (let n = 0; ; ) {
    for (const tope = n + 1500; n < tope; n++) {
      if (Math.clz32(sha256(`${reto}:${n}`)[0]) >= dificultad) return { reto, n };
    }
    await new Promise((r) => setTimeout(r, 0));
  }
}

// Pide un reto y lo resuelve. "pedidoEn" permite saber si ha caducado.
export async function prepararPrueba(url, cabeceras) {
  const r = await fetch(url, { headers: cabeceras });
  if (!r.ok) throw new Error("No se pudo preparar la reserva");
  const { reto, dificultad, correo } = await r.json();
  // "correo": la reserva se confirma con un código enviado al email.
  return { ...(await resolver(reto, dificultad)), correo: Boolean(correo), pedidoEn: Date.now() };
}
