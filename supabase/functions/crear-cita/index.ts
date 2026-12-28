// =====================================================================
// ISSIFISS · Edge Function: crear-cita
// -----------------------------------------------------------------------
// Ruta prevista: supabase/functions/crear-cita/index.ts
// Deploy: supabase functions deploy crear-cita
//
// Qué hace:
//  1. Recibe los datos de la reserva desde el frontend (React).
//  2. Valida que el horario elegido siga cayendo dentro de la
//     "disponibilidad" configurada y que NO se solape con ninguna cita
//     activa existente (doble check, además de la constraint de Postgres).
//  3. Crea o reutiliza el registro en "pacientes" (busca por email/teléfono).
//  4. Inserta la cita usando la Service Role Key (evita exponerla en el
//     cliente y evita que el frontend escriba directamente en la tabla).
//  5. Devuelve la cita creada, incluido su token_cancelacion.
//  6. Notifica la nueva cita por email al fisio y, si el paciente dejó
//     email, le envía la confirmación con el enlace para cancelarla.
//
// Variables de entorno necesarias (se configuran con `supabase secrets set`):
//  - SUPABASE_URL
//  - SUPABASE_SERVICE_ROLE_KEY   (NUNCA usar la anon key aquí)
//  - RESEND_API_KEY              (https://resend.com/api-keys)
//  - RESEND_FROM                 (opcional, por defecto "issifiss <onboarding@resend.dev>")
//  - EMAIL_FISIO                 (opcional, email del fisio que recibe el aviso)
//  - SITE_URL                    (opcional, ej: https://issifiss.com — para el enlace de cancelación)
// =====================================================================

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";
import { corsHeaders, enviarEmail, jsonResponse } from "../_shared/resend.ts";
import { dentroDeLimites, emailValido, encajaEnFranja, escaparHtml, esUuid, huella, ipDe, MAX_DIAS_ANTELACION, MENSAJE_LIMITE, nombreValido, telefonoValido } from "../_shared/seguridad.ts";
import { dominioRecibeCorreo, emailCanonico, esDesechable, telefonoCanonico } from "../_shared/contacto.ts";
import { comprobarReto, crearReto, DIFICULTAD } from "../_shared/reto.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
// Se mantiene el destinatario actual por si el secreto EMAIL_FISIO no está puesto.
const EMAIL_FISIO = Deno.env.get("EMAIL_FISIO") ?? "rubio-n13@hotmail.com";
// URL pública del frontend, para construir el enlace de cancelación que se envía al paciente.
const SITE_URL = (Deno.env.get("SITE_URL") ?? "http://localhost:5173").replace(/\/$/, "");

// Zona horaria de la clínica: toda la lógica de "qué día/hora es esto" para
// comparar contra la tabla "disponibilidad" debe hacerse en esta zona, no en
// UTC — si no, una cita a primera/última hora puede caer en el día
// equivocado según la época del año (CET/CEST).
const TZ = "Europe/Madrid";

// Topes contra reservas masivas. Una clínica da unas 10 citas al día y nadie
// normal pide más de dos o tres seguidas. El Wi-Fi del gimnasio es una sola
// conexión para muchos pacientes: por eso el tope por conexión no es más bajo.
const MAX_CITAS_CONEXION_HORA = 4;
const MAX_CITAS_CONEXION_DIA = 8;
const MAX_CITAS_CONTACTO_DIA = 4;
const MAX_CITAS_WEB_HORA = 15; // entre todos: frena un ataque desde muchas IP
const MAX_CITAS_WEB_DIA = 40;
const MAX_SIN_CONFIRMAR = 4; // por paciente, a la vez
const MENSAJE_PAUSA = "Ahora mismo no podemos aceptar más reservas online. Llámanos al 655 65 87 57 y te damos cita.";

// Cliente con permisos de administrador — solo vive dentro de la Edge Function
const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// 0=domingom ... 6=sábado, igual que Date.prototype.getDay() y la columna
// "disponibilidad.dia_semana", pero calculado en la zona horaria de la clínica.
function diaSemanaLocal(fecha: Date): number {
  const dia = new Intl.DateTimeFormat("en-US", { timeZone: TZ, weekday: "short" }).format(fecha);
  const mapa: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  return mapa[dia];
}

// "HH:MM:SS" en la zona horaria de la clínica, para comparar con "hora_inicio"/"hora_fin".
function horaLocal(fecha: Date): string {
  const partes = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(fecha);
  const obtener = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? "00";
  return `${obtener("hour")}:${obtener("minute")}:${obtener("second")}`;
}

function formatearFecha(fecha: Date) {
  return fecha.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
}

function formatearHora(fecha: Date) {
  return fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
}

async function notificarNuevaCita(datos: {
  servicioNombre: string;
  pacienteNombre: string;
  pacienteTelefono?: string | null;
  pacienteEmail?: string | null;
  inicio: Date;
  notas?: string | null;
  tokenConfirmacion: string;
}) {
  const fechaFmt = formatearFecha(datos.inicio);
  const horaFmt = formatearHora(datos.inicio);
  const enlaceConfirmar = `${SITE_URL}/confirmar?token=${datos.tokenConfirmacion}`;

  await enviarEmail({
    to: [EMAIL_FISIO],
    subject: `Nueva solicitud de cita: ${datos.pacienteNombre} · ${fechaFmt}`,
    html: `
      <h2>Nueva solicitud de cita (pendiente de confirmar)</h2>
      <p><strong>Servicio:</strong> ${escaparHtml(datos.servicioNombre)}</p>
      <p><strong>Fecha:</strong> ${fechaFmt}</p>
      <p><strong>Hora:</strong> ${horaFmt}</p>
      <p><strong>Paciente:</strong> ${escaparHtml(datos.pacienteNombre)}</p>
      ${datos.pacienteTelefono ? `<p><strong>Teléfono:</strong> ${escaparHtml(datos.pacienteTelefono)}</p>` : ""}
      ${datos.pacienteEmail ? `<p><strong>Email:</strong> ${escaparHtml(datos.pacienteEmail)}</p>` : ""}
      ${datos.notas ? `<p><strong>Notas:</strong> ${escaparHtml(datos.notas)}</p>` : ""}
      <p>
        <a href="${enlaceConfirmar}" style="display:inline-block;background:#146A5D;color:#fff;
           text-decoration:none;font-weight:600;padding:10px 18px;border-radius:10px;">
          Confirmar cita
        </a>
      </p>
      <p>O entra al panel de issifiss. El paciente recibirá un email en cuanto la confirmes.</p>
    `,
  });
}

// Al reservar, la cita queda en estado "pendiente" hasta que el fisio la
// confirme desde el panel — este email es solo el aviso de que la solicitud
// se ha recibido. El email de confirmación real se envía aparte, desde la
// Edge Function "notificar-confirmacion", cuando el fisio la confirma.
async function notificarSolicitudPaciente(datos: {
  pacienteEmail: string;
  pacienteNombre: string;
  servicioNombre: string;
  inicio: Date;
  tokenCancelacion: string;
}) {
  const fechaFmt = formatearFecha(datos.inicio);
  const horaFmt = formatearHora(datos.inicio);
  const enlaceCancelacion = `${SITE_URL}/cancelar?token=${datos.tokenCancelacion}`;

  await enviarEmail({
    to: [datos.pacienteEmail],
    subject: `Hemos recibido tu solicitud de cita en issifiss · ${fechaFmt}`,
    html: `
      <h2>¡Solicitud recibida!</h2>
      <p>Hola ${escaparHtml(datos.pacienteNombre)}, hemos registrado tu solicitud de cita:</p>
      <p><strong>Servicio:</strong> ${escaparHtml(datos.servicioNombre)}</p>
      <p><strong>Fecha:</strong> ${fechaFmt}</p>
      <p><strong>Hora:</strong> ${horaFmt}</p>
      <p>Tu fisio la revisará y te avisaremos por email en cuanto quede confirmada.</p>
      <p>Si necesitas cancelarla, puedes hacerlo desde este enlace:</p>
      <p><a href="${enlaceCancelacion}">${enlaceCancelacion}</a></p>
    `,
  });
}

interface CrearCitaPayload {
  servicio_id: string;
  fecha_hora_inicio: string; // ISO 8601, ej: "2026-09-10T10:00:00.000Z"
  paciente: {
    nombre: string;
    telefono?: string;
    email?: string;
  };
  consentimiento_rgpd: boolean;
  notas?: string;
  prueba?: { reto: string; n: number };
  web?: string; // campo trampa: invisible en el formulario
}

serve(async (req: Request) => {
  // Preflight CORS
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  // Reto antibots que el navegador resuelve mientras se rellena el formulario.
  if (req.method === "GET") {
    if (!(await dentroDeLimites(supabaseAdmin, [{ tipo: "reto-ip", valor: ipDe(req), max: 60, minutos: 60 }]))) {
      return jsonResponse({ error: MENSAJE_LIMITE }, 429);
    }
    return jsonResponse({ reto: await crearReto(SERVICE_ROLE_KEY), dificultad: DIFICULTAD }, 200);
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Método no permitido" }, 405);
  }

  try {
    const payload: CrearCitaPayload = await req.json();

    // ---- Validaciones básicas de entrada ----
    if (!esUuid(payload?.servicio_id) || typeof payload.fecha_hora_inicio !== "string") {
      return jsonResponse({ error: "Faltan datos obligatorios" }, 400);
    }
    const nombre = nombreValido(payload.paciente?.nombre);
    if (!nombre) {
      return jsonResponse({ error: "Escribe tu nombre y apellidos, sin enlaces ni símbolos" }, 400);
    }
    const email = payload.paciente.email ? emailValido(payload.paciente.email) : null;
    if (payload.paciente.email && !email) {
      return jsonResponse({ error: "El email no parece correcto. Revísalo." }, 400);
    }
    const telefono = payload.paciente.telefono ? telefonoValido(payload.paciente.telefono) : null;
    if (payload.paciente.telefono && !telefono) {
      return jsonResponse({ error: "El teléfono no parece correcto. Revísalo." }, 400);
    }
    if (!email && !telefono) {
      return jsonResponse({ error: "Indica un email o un teléfono de contacto" }, 400);
    }
    const notas = typeof payload.notas === "string" ? payload.notas.trim().slice(0, 1000) || null : null;
    if (payload.consentimiento_rgpd !== true) {
      return jsonResponse({ error: "Debes aceptar el consentimiento de tratamiento de datos" }, 400);
    }

    // ---- Límite de intentos (los que fallan también cuentan) ----
    const ip = ipDe(req);
    if (
      !(await dentroDeLimites(supabaseAdmin, [
        { tipo: "reservar-ip", valor: ip, max: 15, minutos: 60 },
      ]))
    ) {
      return jsonResponse({ error: MENSAJE_LIMITE }, 429);
    }

    // ---- ¿Es una persona? ----
    // El campo trampa no se ve en la página: solo lo rellena un robot.
    const retoId = payload.web ? null : await comprobarReto(payload.prueba, SERVICE_ROLE_KEY);
    if (!retoId || !(await dentroDeLimites(supabaseAdmin, [{ tipo: "reto", valor: retoId, max: 1, minutos: 60 }]))) {
      console.warn("Reserva rechazada: no ha pasado la prueba antibots");
      return jsonResponse({ error: "No hemos podido comprobar la reserva. Recarga la página y vuelve a intentarlo.", codigo: "prueba" }, 403);
    }
    if (email && (esDesechable(email) || !(await dominioRecibeCorreo(email)))) {
      return jsonResponse({ error: "Ese email no puede recibir correo. Revísalo o deja solo tu teléfono." }, 400);
    }

    // ---- 1. Obtener el servicio para conocer su duración ----
    const { data: servicio, error: servicioError } = await supabaseAdmin
      .from("servicios")
      .select("id, nombre, duracion_minutos, precio, activo")
      .eq("id", payload.servicio_id)
      .single();

    if (servicioError || !servicio || !servicio.activo) {
      return jsonResponse({ error: "Servicio no válido" }, 400);
    }

    const inicio = new Date(payload.fecha_hora_inicio);
    if (isNaN(inicio.getTime())) {
      return jsonResponse({ error: "Fecha/hora no válida" }, 400);
    }
    const fin = new Date(inicio.getTime() + servicio.duracion_minutos * 60_000);

    // No permitir reservas en el pasado
    if (inicio.getTime() < Date.now()) {
      return jsonResponse({ error: "No se puede reservar una fecha pasada" }, 400);
    }

    if (inicio.getTime() > Date.now() + MAX_DIAS_ANTELACION * 86_400_000) {
      return jsonResponse({ error: "Esa fecha está demasiado lejos" }, 400);
    }

    // ---- 2. Comprobar que el horario cae dentro de la disponibilidad configurada ----
    const diaSemana = diaSemanaLocal(inicio); // 0=domingo ... 6=sábado, hora local de la clínica
    const horaInicioStr = horaLocal(inicio); // "HH:MM:SS"

    const { data: franjas, error: franjasError } = await supabaseAdmin
      .from("disponibilidad")
      .select("hora_inicio, hora_fin")
      .eq("dia_semana", diaSemana)
      .eq("activo", true);

    if (franjasError) {
      return jsonResponse({ error: "Error comprobando disponibilidad" }, 500);
    }

    const dentroDeFranja = encajaEnFranja(horaInicioStr, servicio.duracion_minutos, franjas ?? []);

    if (!dentroDeFranja) {
      return jsonResponse({ error: "El horario elegido no está disponible" }, 409);
    }

    // ---- 3. Comprobar que no se solapa con ninguna cita activa existente ----
    // (la constraint EXCLUDE de Postgres es la red de seguridad final, pero
    //  comprobamos aquí también para devolver un mensaje claro al usuario)
    const { data: solapadas, error: solapeError } = await supabaseAdmin
      .from("citas")
      .select("id")
      .in("estado", ["pendiente", "confirmada"])
      .lt("fecha_hora_inicio", fin.toISOString())
      .gt("fecha_hora_fin", inicio.toISOString());

    if (solapeError) {
      return jsonResponse({ error: "Error comprobando solapamientos" }, 500);
    }
    if (solapadas && solapadas.length > 0) {
      return jsonResponse({ error: "Ese horario acaba de ser reservado por otra persona" }, 409);
    }

    // ---- 4. Buscar o crear el paciente ----
    // Si quien reserva tiene una cuenta de cliente (envía su propio access
    // token, no la anon key), la enlazamos a SU paciente en vez de usar el
    // matching por email/teléfono pensado para invitados — así no se le crea
    // un paciente duplicado cada vez que reserva.
    let usuarioAutenticadoId: string | null = null;
    let emailAutenticadoVerificado: string | null = null;
    let emailCuenta: string | null = null;
    const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
    if (token) {
      const { data: userData, error: userError } = await supabaseAdmin.auth.getUser(token);
      if (!userError && userData?.user) {
        usuarioAutenticadoId = userData.user.id;
        emailCuenta = userData.user.email ?? null;
        // Si la confirmación por email está desactivada en Supabase, el email
        // sale "confirmado" sin haberse comprobado. confirmation_sent_at solo
        // existe cuando se envió de verdad el correo.
        const u = userData.user;
        emailAutenticadoVerificado = u.email_confirmed_at && u.confirmation_sent_at ? (u.email ?? null) : null;
      }
    }

    // ---- Topes de citas ----
    // Justo antes de guardar nada: un hueco ocupado o un dato mal escrito no
    // gastan el cupo. El tope general no afecta a cuentas con email verificado.
    const topes = [
      { tipo: "cita-ip-hora", valor: ip, max: MAX_CITAS_CONEXION_HORA, minutos: 60 },
      { tipo: "cita-ip-dia", valor: ip, max: MAX_CITAS_CONEXION_DIA, minutos: 24 * 60 },
      ...(email ? [{ tipo: "cita-email", valor: emailCanonico(email), max: MAX_CITAS_CONTACTO_DIA, minutos: 24 * 60 }] : []),
      ...(telefono ? [{ tipo: "cita-telefono", valor: telefonoCanonico(telefono), max: MAX_CITAS_CONTACTO_DIA, minutos: 24 * 60 }] : []),
    ];
    if (!(await dentroDeLimites(supabaseAdmin, topes))) {
      console.warn("Reserva rechazada: tope por conexión o contacto");
      return jsonResponse({ error: "Has pedido varias citas seguidas. Para más, llámanos al 655 65 87 57." }, 429);
    }
    if (
      !emailAutenticadoVerificado &&
      !(await dentroDeLimites(supabaseAdmin, [
        { tipo: "cita-web-hora", valor: "todas", max: MAX_CITAS_WEB_HORA, minutos: 60 },
        { tipo: "cita-web-dia", valor: "todas", max: MAX_CITAS_WEB_DIA, minutos: 24 * 60 },
      ]))
    ) {
      console.error("RESERVAS EN PAUSA: se ha superado el tope general. Posible ataque.");
      return jsonResponse({ error: MENSAJE_PAUSA }, 503);
    }

    let pacienteId: string;

    if (usuarioAutenticadoId) {
      const { data: pacientePropio } = await supabaseAdmin
        .from("pacientes")
        .select("id")
        .eq("user_id", usuarioAutenticadoId)
        .maybeSingle();

      if (pacientePropio) {
        pacienteId = pacientePropio.id;
      } else {
        // Puede que ya hubiera reservado como invitado antes de crear su
        // cuenta (o antes de confirmar el email): si hay un paciente sin
        // cuenta enlazada con ESE MISMO email, lo adoptamos en vez de crear
        // uno nuevo duplicado. Importante: el email de match tiene que ser
        // el email YA VERIFICADO de la cuenta autenticada (userData.user.email),
        // nunca el que venga en payload.paciente.email — si no, cualquiera con
        // una cuenta podría escribir el email de OTRA persona en el body y
        // quedar vinculado a su ficha de paciente (con todo su historial de
        // citas y notas de salud). Tampoco se hace matching por teléfono aquí
        // por el mismo motivo: ese campo tampoco está verificado.
        const { data: pacienteSinEnlazar } = emailAutenticadoVerificado
          ? await supabaseAdmin
              .from("pacientes")
              .select("id")
              .is("user_id", null)
              .eq("email", emailAutenticadoVerificado)
              .limit(1)
              .maybeSingle()
          : { data: null };

        if (pacienteSinEnlazar) {
          const { error: enlazarError } = await supabaseAdmin
            .from("pacientes")
            .update({ user_id: usuarioAutenticadoId })
            .eq("id", pacienteSinEnlazar.id);
          if (enlazarError) {
            return jsonResponse({ error: "No se pudo vincular tu cuenta al paciente" }, 500);
          }
          pacienteId = pacienteSinEnlazar.id;
        } else {
          const { data: nuevoPaciente, error: pacienteError } = await supabaseAdmin
            .from("pacientes")
            .insert({
              nombre,
              telefono,
              email: emailCuenta ?? email,
              user_id: usuarioAutenticadoId,
              consentimiento_rgpd: true,
              consentimiento_fecha: new Date().toISOString(),
            })
            .select("id")
            .single();

          if (pacienteError || !nuevoPaciente) {
            return jsonResponse({ error: "No se pudo registrar el paciente" }, 500);
          }
          pacienteId = nuevoPaciente.id;
        }
      }
    } else {
      // Invitado sin sesión: el email/teléfono del body no está verificado,
      // así que solo se reutiliza un paciente que sea también de invitado
      // (user_id null). Sin este filtro, cualquiera podría escribir el
      // email/teléfono de un cliente YA REGISTRADO y crearle citas falsas
      // colgadas de su ficha real.
      //
      // El teléfono solo sirve para buscar cuando ninguno de los dos dejó
      // email. Antes bastaba con que coincidiera: alguien podía reservar con
      // el teléfono de otra persona y SU propio email, esperar a que la
      // víctima reservara, y reclamar después la ficha común con su cuenta.
      const busqueda = supabaseAdmin.from("pacientes").select("id").is("user_id", null);
      const { data: existente } = await (email
        ? busqueda.eq("email", email)
        : busqueda.is("email", null).eq("telefono", telefono!)
      )
        .limit(1)
        .maybeSingle();

      if (existente) {
        pacienteId = existente.id;
      } else {
        const { data: nuevoPaciente, error: pacienteError } = await supabaseAdmin
          .from("pacientes")
          .insert({
            nombre,
            telefono,
            email,
            consentimiento_rgpd: true,
            consentimiento_fecha: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (pacienteError || !nuevoPaciente) {
          return jsonResponse({ error: "No se pudo registrar el paciente" }, 500);
        }
        pacienteId = nuevoPaciente.id;
      }
    }

    // Un mismo paciente no puede acumular solicitudes sin confirmar.
    const { count: sinConfirmar } = await supabaseAdmin
      .from("citas")
      .select("id", { count: "exact", head: true })
      .eq("paciente_id", pacienteId)
      .eq("estado", "pendiente")
      .gt("fecha_hora_inicio", new Date().toISOString());
    if ((sinConfirmar ?? 0) >= MAX_SIN_CONFIRMAR) {
      return jsonResponse({ error: "Ya tienes varias citas pendientes de confirmar. Espera a que las revisemos o llámanos." }, 429);
    }

    // ---- 5. Insertar la cita ----
    // Si dos peticiones llegan a la vez para el mismo hueco, la constraint
    // "no_solapamiento_citas" de Postgres rechazará la segunda automáticamente.
    const { data: cita, error: citaError } = await supabaseAdmin
      .from("citas")
      .insert({
        paciente_id: pacienteId,
        servicio_id: servicio.id,
        fecha_hora_inicio: inicio.toISOString(),
        fecha_hora_fin: fin.toISOString(),
        estado: "pendiente",
        precio: servicio.precio,
        notas,
        origen: (await huella(`origen|${ip}`)).slice(0, 16),
      })
      .select("id, token_cancelacion, token_confirmacion, fecha_hora_inicio, fecha_hora_fin, estado")
      .single();

    if (citaError) {
      // Código 23P01 = violación de exclusion constraint (solapamiento detectado por Postgres)
      if (citaError.code === "23P01") {
        return jsonResponse({ error: "Ese horario acaba de ser reservado por otra persona" }, 409);
      }
      return jsonResponse({ error: "No se pudo crear la cita" }, 500);
    }

    // Avisos por email. Si esto falla, no debe impedir que la reserva se
    // confirme al paciente en la UI: la cita ya quedó guardada arriba.
    const servicioNombre = (servicio as { nombre?: string }).nombre ?? "Sesión";

    await Promise.all([
      notificarNuevaCita({
        servicioNombre,
        pacienteNombre: nombre,
        pacienteTelefono: telefono,
        pacienteEmail: email,
        inicio,
        notas,
        tokenConfirmacion: cita.token_confirmacion,
      }),
      email
        ? notificarSolicitudPaciente({
            pacienteEmail: email,
            pacienteNombre: nombre,
            servicioNombre,
            inicio,
            tokenCancelacion: cita.token_cancelacion,
          })
        : Promise.resolve(),
    ]);

    // "token_confirmacion" es para el enlace del email al fisio — no debe
    // devolverse en la respuesta pública que recibe el navegador del paciente.
    const { token_confirmacion: _tokenConfirmacion, ...citaPublica } = cita;
    return jsonResponse({ cita: citaPublica }, 201);
  } catch (err) {
    console.error(err);
    return jsonResponse({ error: "Error inesperado en el servidor" }, 500);
  }
});
