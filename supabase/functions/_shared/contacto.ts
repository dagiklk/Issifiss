// =====================================================================
// ISSIFISS · ¿Es un contacto real?
// =====================================================================

// Correos de usar y tirar más comunes. No pretende ser completa: es un filtro
// más, y los límites por conexión y por contacto cubren el resto.
const DESECHABLES = new Set(
  ("mailinator.com guerrillamail.com guerrillamail.net sharklasers.com grr.la yopmail.com yopmail.net yopmail.fr 10minutemail.com 10minutemail.net " +
    "temp-mail.org temp-mail.io tempmail.com tempmail.dev tempmailo.com tempr.email throwawaymail.com trashmail.com trashmail.de getnada.com nada.email " +
    "maildrop.cc dispostable.com fakeinbox.com mailnesia.com mintemail.com mohmal.com moakt.com emailondeck.com spamgourmet.com mytemp.email " +
    "burnermail.io inboxkitten.com mail-temp.com tmpmail.org tmpmail.net 1secmail.com 1secmail.net discard.email emailfake.com").split(" "),
);

export function esDesechable(email: string): boolean {
  const dominio = email.split("@")[1];
  return DESECHABLES.has(dominio) || [...DESECHABLES].some((d) => dominio.endsWith(`.${d}`));
}

/** La misma persona escrita de varias formas: ana.p+1@gmail.com = anap@gmail.com */
export function emailCanonico(email: string): string {
  let [usuario, dominio] = email.split("@");
  usuario = usuario.split("+")[0];
  if (dominio === "googlemail.com") dominio = "gmail.com";
  if (dominio === "gmail.com") usuario = usuario.replaceAll(".", "");
  return `${usuario}@${dominio}`;
}

/** 600 000 000, +34600000000 y 0034 600-000-000 son el mismo teléfono. */
export const telefonoCanonico = (t: string) => t.replace(/\D/g, "").slice(-9);

/** En IPv6 una sola conexión dispone de millones de direcciones: cuenta la red. */
export function redDe(ip: string): string {
  if (!ip.includes(":")) return ip;
  if (/^::ffff:\d+\.\d+\.\d+\.\d+$/i.test(ip)) return ip.slice(7);
  const [antes, despues = ""] = ip.toLowerCase().split("::");
  const a = antes ? antes.split(":") : [];
  const d = despues ? despues.split(":") : [];
  const grupos = ip.includes("::") ? [...a, ...Array(Math.max(0, 8 - a.length - d.length)).fill("0"), ...d] : a;
  return grupos.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, "")).join(":") + "::/64";
}

/**
 * ¿Puede recibir correo ese dominio? Consulta DNS y envía solo el dominio,
 * nunca la dirección. Si la consulta falla se da por bueno: un problema de red
 * no puede dejar a un paciente sin cita.
 */
export async function dominioRecibeCorreo(email: string, buscar: typeof fetch = fetch): Promise<boolean> {
  const dns = async (tipo: "MX" | "A") => {
    const r = await buscar(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(email.split("@")[1])}&type=${tipo}`, {
      headers: { accept: "application/dns-json" },
      signal: AbortSignal.timeout(1500),
    });
    if (!r.ok) throw new Error(`DNS ${r.status}`);
    return (await r.json()) as { Status: number; Answer?: { type: number; data: string }[] };
  };
  try {
    const mx = await dns("MX");
    if (mx.Status === 3) return false; // el dominio no existe
    if (mx.Status !== 0) return true;
    const registros = (mx.Answer ?? []).filter((x) => x.type === 15);
    if (registros.length) return registros.some((x) => !/^\d+ \.$/.test(x.data)); // "0 ." = no acepta correo
    const a = await dns("A");
    return a.Status !== 0 || (a.Answer ?? []).length > 0;
  } catch {
    return true;
  }
}
