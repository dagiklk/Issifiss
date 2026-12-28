// =====================================================================
// ISSIFISS · Helper compartido para enviar emails vía Resend
// Usado por las Edge Functions crear-cita y cancelar-cita.
// =====================================================================

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
// Mientras no verifiques un dominio propio en Resend, el remitente tiene que
// ser "onboarding@resend.dev" y solo llegará a la cuenta con la que te registraste.
const RESEND_FROM = Deno.env.get("RESEND_FROM") ?? "issifiss <onboarding@resend.dev>";

export async function enviarEmail(opts: { to: string[]; subject: string; html: string }): Promise<boolean> {
  const to = opts.to.filter(Boolean);
  if (to.length === 0) {
    console.error("Email sin destinatario (¿falta configurar EMAIL_FISIO?).");
    return false;
  }
  if (!RESEND_API_KEY) {
    console.error("RESEND_API_KEY no está configurada: no se envía el email.");
    return false;
  }

  try {
    const respuesta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: RESEND_FROM, ...opts, to }),
    });

    if (!respuesta.ok) {
      console.error("Resend devolvió un error:", await respuesta.text());
    }
    return respuesta.ok;
  } catch (err) {
    // Un fallo al enviar el email nunca debe romper la operación que lo dispara
    // (la cita ya está guardada/cancelada en la base de datos).
    console.error("No se pudo enviar el email:", err);
    return false;
  }
}

// Cabeceras CORS básicas para permitir llamadas desde el frontend en React
export const corsHeaders = {
  // "*" no abre ninguna puerta aquí: estas funciones no usan cookies, así que
  // otra web no puede actuar en nombre de un paciente que la visite.
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

export function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}
