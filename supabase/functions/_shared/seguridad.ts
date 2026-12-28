// =====================================================================
// ISSIFISS · Validación, escapado y límite de intentos
// Compartido por las Edge Functions públicas.
// =====================================================================
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { redDe } from "./contacto.ts";

/** Escapa texto del usuario antes de meterlo en el HTML de un email. */
export function escaparHtml(valor: unknown): string {
  return String(valor ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
}

/** Texto en una línea, sin caracteres de control (nombres, asuntos). */
export function unaLinea(valor: unknown, max: number): string {
  // deno-lint-ignore no-control-regex
  return String(valor ?? "").replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, " ").trim().slice(0, max);
}

/**
 * Nombre de quien reserva. Va en emails que salen de la clínica, así que no
 * admite enlaces: si no, cualquiera podría usarlos para enviar publicidad o
 * phishing a terceros en nombre de issifiss.
 */
export function nombreValido(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const n = unaLinea(valor, 121);
  if (n.length < 2 || n.length > 120 || /[<>@\\/]|www\.|https?:|\.(com|net|org|es|io|ru|info)\b/i.test(n)) return null;
  return n;
}

export function emailValido(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const e = valor.trim().toLowerCase();
  return e.length <= 254 && /^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(e) ? e : null;
}

export function telefonoValido(valor: unknown): string | null {
  if (typeof valor !== "string") return null;
  const t = valor.trim();
  const cifras = t.replace(/\D/g, "").length;
  return t.length <= 30 && /^[+\d\s().-]+$/.test(t) && cifras >= 9 && cifras <= 15 ? t : null;
}

export const esUuid = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);

const aMinutos = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3, 5));

/**
 * ¿Empieza la cita en un hueco real de alguna franja? En minutos y no
 * comparando "HH:MM": una cita de 23:50 a 00:10 pasaba la comparación de texto
 * porque "00:10" es menor que la hora de cierre.
 */
export function encajaEnFranja(
  horaInicio: string,
  duracionMin: number,
  franjas: { hora_inicio: string; hora_fin: string }[],
): boolean {
  if (!horaInicio.endsWith(":00")) return false;
  const ini = aMinutos(horaInicio);
  return franjas.some((f) => {
    const desde = aMinutos(f.hora_inicio);
    return ini >= desde && ini + duracionMin <= aMinutos(f.hora_fin) && (ini - desde) % duracionMin === 0;
  });
}

export const MAX_DIAS_ANTELACION = 90;

export async function huella(texto: string): Promise<string> {
  const sal = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`${sal}|${texto}`));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}

export type Limite = { tipo: string; valor: string; max: number; minutos: number };

/**
 * true si se puede seguir. Guarda solo hashes. Si la base de datos no responde
 * deja pasar: preferimos aceptar una reserva a bloquear a un paciente.
 */
export async function dentroDeLimites(db: SupabaseClient, limites: Limite[]): Promise<boolean> {
  for (const l of limites) {
    const { data, error } = await db.rpc("permitir_intento", {
      p_clave: `${l.tipo}:${await huella(l.valor)}`,
      p_max: l.max,
      p_minutos: l.minutos,
    });
    if (error) console.error("Límite de intentos no disponible:", error.message);
    else if (data === false) return false;
  }
  return true;
}

export function ipDe(req: Request): string {
  return redDe(
    req.headers.get("cf-connecting-ip") ??
    req.headers.get("x-real-ip") ??
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() ??
    "desconocida",
  );
}

export const MENSAJE_LIMITE = "Has hecho demasiados intentos seguidos. Espera un rato o llámanos por teléfono.";
