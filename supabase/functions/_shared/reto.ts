// =====================================================================
// ISSIFISS · Prueba antibots sin CAPTCHA
// El navegador tiene que resolver un pequeño cálculo antes de reservar. Una
// persona no lo nota (se hace mientras rellena el formulario); a un robot le
// obliga a gastar tiempo en CADA cita y a ejecutar código, no solo a repetir
// una petición. Cada reto está firmado, caduca y sirve una sola vez.
// =====================================================================
export const DIFICULTAD = 16; // bits a cero: unas 65.000 operaciones de media
const VALIDEZ_MS = 30 * 60_000;
const te = new TextEncoder();
const hex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");

async function firmar(texto: string, secreto: string): Promise<string> {
  const clave = await crypto.subtle.importKey("raw", te.encode(`reto|${secreto}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", clave, te.encode(texto)));
}

export async function crearReto(secreto: string, ahora = Date.now()): Promise<string> {
  const base = `${ahora}.${crypto.randomUUID()}`;
  return `${base}.${await firmar(base, secreto)}`;
}

/** Devuelve el identificador del reto si es válido (para gastarlo), o null. */
export async function comprobarReto(prueba: unknown, secreto: string, ahora = Date.now()): Promise<string | null> {
  const { reto, n } = (prueba ?? {}) as { reto?: unknown; n?: unknown };
  if (typeof reto !== "string" || reto.length > 200 || !Number.isSafeInteger(n) || (n as number) < 0) return null;
  const [fecha, id, firma, ...resto] = reto.split(".");
  if (resto.length || !fecha || !id || !firma) return null;
  const esperada = await firmar(`${fecha}.${id}`, secreto);
  let dif = esperada.length ^ firma.length;
  for (let i = 0; i < esperada.length; i++) dif |= esperada.charCodeAt(i) ^ firma.charCodeAt(i);
  if (dif !== 0) return null;
  const edad = ahora - Number(fecha);
  if (!(edad >= 0 && edad <= VALIDEZ_MS)) return null;
  const h = new DataView(await crypto.subtle.digest("SHA-256", te.encode(`${reto}:${n}`)));
  return Math.clz32(h.getUint32(0)) >= DIFICULTAD ? id : null;
}
