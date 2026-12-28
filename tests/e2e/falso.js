// Supabase de mentira para las pruebas: datos inventados, en memoria. Ninguna
// prueba sale a internet ni toca la base de datos real.
export const API = "http://supabase.test";
export const TOKEN = "8f2c41d7-0000-4000-8000-000000000001";
const HOY = "2027-01-12"; // martes
export const AHORA = new Date(`${HOY}T11:05:00Z`); // 12:05 en Madrid

export function datos() {
  const servicios = [
    { id: "s1", nombre: "Fisioterapia Deportiva", descripcion: "Prevención y recuperación.", duracion_minutos: 60, precio: 40, activo: true },
    { id: "s2", nombre: "Vendaje", descripcion: "Apoyo muscular.", duracion_minutos: 20, precio: 10, activo: true },
  ];
  const pacientes = [
    { id: "p1", nombre: "Sara Castro", telefono: "600000010", email: "sara@ejemplo.com", dni: "", notas_generales: "", fecha_alta: "2026-09-10", consentimiento_rgpd: true, user_id: null },
    { id: "p2", nombre: "Pablo Serrano", telefono: "600000012", email: "pablo@ejemplo.com", dni: "", notas_generales: "", fecha_alta: "2026-09-10", consentimiento_rgpd: true, user_id: null },
    { id: "pm", nombre: "Marta Ruiz", telefono: "600000021", email: "marta@ejemplo.com", dni: "", notas_generales: "", fecha_alta: "2026-09-10", consentimiento_rgpd: true, user_id: "u1" },
  ];
  const cita = (id, paciente_id, servicio_id, inicio, min, estado, precio, token = id) => ({
    id, paciente_id, servicio_id, estado, precio, notas: "", token_cancelacion: token, creado_en: inicio,
    fecha_hora_inicio: inicio, fecha_hora_fin: new Date(Date.parse(inicio) + min * 60000).toISOString(),
  });
  const citas = [
    cita("c1", "p1", "s2", `${HOY}T09:20:00.000Z`, 20, "completada", 10),
    cita("c2", "p2", "s1", `${HOY}T10:00:00.000Z`, 60, "confirmada", 40),
    cita("c3", "pm", "s1", "2027-01-14T09:00:00.000Z", 60, "pendiente", 40, TOKEN),
  ];
  const disponibilidad = [1, 2, 3, 4, 5].flatMap((d) => [
    { id: `${d}a`, dia_semana: d, hora_inicio: "09:00:00", hora_fin: "14:00:00", activo: true },
    { id: `${d}b`, dia_semana: d, hora_inicio: "16:00:00", hora_fin: "20:00:00", activo: true },
  ]);
  return {
    servicios, pacientes, citas, disponibilidad, facturas: [],
    datos_facturacion: [{ id: true, nombre: "Fisio de Prueba", profesion: "Fisioterapeuta", nif: "00000000T", colegiado: "0", direccion: "Calle Falsa 1" }],
  };
}

const usuario = (rol) => ({ id: "u1", email: rol === "admin" ? "fisio@ejemplo.com" : "marta@ejemplo.com", aud: "authenticated", role: "authenticated", user_metadata: { nombre: "Marta Ruiz" }, app_metadata: {} });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const sesion = (rol) => ({
  access_token: `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ sub: "u1", exp: 4102444800, role: "authenticated" })}.x`,
  refresh_token: "r", token_type: "bearer", expires_in: 9999999, expires_at: 4102444800, user: usuario(rol),
});

// rol: null (visitante), "cliente" o "admin". Devuelve la base de datos y las
// peticiones hechas, para poder comprobar qué se ha enviado.
export async function preparar(page, { rol = null, bd = datos(), caido = [], errores = [], correo = false } = {}) {
  let actual = rol;
  const peticiones = [];
  await page.clock.setFixedTime(AHORA);
  if (rol) await page.addInitScript((s) => localStorage.setItem("sb-supabase-auth-token", s), JSON.stringify(sesion(rol)));
  page.on("pageerror", (e) => errores.push(e.message));
  const completa = (c) => ({ ...c, pacientes: bd.pacientes.find((p) => p.id === c.paciente_id), servicios: bd.servicios.find((s) => s.id === c.servicio_id) });

  await page.route(`${API}/**`, async (route) => {
    const req = route.request();
    const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "content-range" };
    if (req.method() === "OPTIONS") return route.fulfill({ status: 200, headers: cors });
    const url = new URL(req.url());
    const cuerpo = req.postData() ? JSON.parse(req.postData()) : {};
    peticiones.push({ metodo: req.method(), ruta: url.pathname, cuerpo });
    const responde = (json, status = 200, extra = {}) => route.fulfill({ status, headers: { ...cors, ...extra }, json });
    if (caido.some((c) => url.pathname.includes(c))) return responde({ message: "caído" }, 500);

    const nombre = url.pathname.split("/").pop();
    if (url.pathname.startsWith("/auth/v1/token")) {
      if (cuerpo.password !== "correcta1") return responde({ code: "invalid_credentials", msg: "Invalid login credentials" }, 400);
      actual = cuerpo.email.startsWith("fisio") ? "admin" : "cliente";
      return responde(sesion(actual));
    }
    if (url.pathname.startsWith("/auth/v1/logout")) return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.startsWith("/auth/v1/user")) return responde(usuario(actual));
    if (nombre === "is_admin") return responde(actual === "admin");
    if (nombre === "crear_factura") {
      const c = completa(bd.citas.find((x) => x.id === cuerpo.p_cita_id));
      if (c.estado !== "completada") return responde({ message: "Solo se puede facturar una sesión completada" }, 400);
      const f = { id: `f${bd.facturas.length}`, numero: `2027-${String(bd.facturas.length + 1).padStart(3, "0")}`, cita_id: c.id, paciente_id: c.paciente_id, fecha: HOY, concepto: c.servicios.nombre, importe: c.precio, forma_pago: cuerpo.p_forma_pago, nombre_cliente: c.pacientes.nombre, dni_cliente: cuerpo.p_dni_cliente };
      bd.facturas.unshift(f);
      return responde(f);
    }
    if (nombre === "crear-cita" && req.method() === "GET") return responde({ reto: "1.prueba.firma", dificultad: 8, correo });
    if (nombre === "crear-cita" && correo) {
      if (!cuerpo.verificacion) return responde({ verificacion: { id: "v1", minutos: 10 } }, 202);
      if (cuerpo.reenviar) return responde({ ok: true, minutos: 10 });
      if (cuerpo.codigo === "000000") return responde({ error: "El código ha caducado. Vuelve a elegir la hora.", caducado: true }, 410);
      if (cuerpo.codigo !== "123456") return responde({ error: "Código incorrecto. Te quedan 4 intentos." }, 400);
      return responde({ cita: { id: "n", token_cancelacion: TOKEN }, cuenta: cuerpo.contrasena ? "creada" : null }, 201);
    }
    if (nombre === "crear-cita") return responde({ cita: { id: "n", token_cancelacion: TOKEN } }, 201);
    if (nombre === "cancelar-cita") {
      const c = bd.citas.find((x) => x.token_cancelacion === (url.searchParams.get("token") ?? cuerpo.token));
      if (!c) return responde({ error: "No se ha encontrado ninguna cita con ese enlace" }, 404);
      if (req.method() === "POST") c.estado = "cancelada";
      return responde({ cita: completa(c) });
    }
    if (nombre === "notificar-confirmacion") return responde({ ok: true });
    if (nombre === "franjas_ocupadas") {
      const [desde, hasta] = url.searchParams.getAll("fecha_hora_inicio").map((v) => v.slice(4));
      return responde(bd.citas.filter((c) => c.estado !== "cancelada" && c.fecha_hora_inicio >= desde && c.fecha_hora_inicio <= hasta));
    }

    // Tablas: lo justo de PostgREST (filtros eq, orden, páginas de 1.000).
    const tabla = bd[nombre];
    if (!tabla) return responde([]);
    const forma = nombre === "citas" ? completa : (x) => x;
    const una = (req.headers().accept ?? "").includes("vnd.pgrst.object");
    const filtros = [...url.searchParams].filter(([, v]) => v.startsWith("eq."));
    let filas = tabla.filter((x) => filtros.every(([k, v]) => String(x[k]) === v.slice(3)));
    if (req.method() === "POST") {
      const nueva = { id: `n${tabla.length}`, creado_en: AHORA.toISOString(), ...cuerpo };
      const previa = nombre === "datos_facturacion" ? tabla[0] : null;
      if (previa) Object.assign(previa, cuerpo);
      else tabla.push(nueva);
      filas = [previa ?? nueva];
    } else if (req.method() === "PATCH") {
      const ids = url.searchParams.get("id")?.match(/^in\.\((.+)\)$/)?.[1].split(",");
      if (ids) filas = filas.filter((x) => ids.includes(x.id));
      filas.forEach((x) => Object.assign(x, cuerpo));
    }
    const total = filas.length;
    const orden = url.searchParams.get("order")?.split(",")[0].split(".");
    if (orden) filas = [...filas].sort((a, b) => (a[orden[0]] < b[orden[0]] ? -1 : 1) * (orden[1] === "desc" ? -1 : 1));
    const desde = Number(url.searchParams.get("offset") ?? 0);
    const pagina = filas.slice(desde, desde + Math.min(Number(url.searchParams.get("limit") ?? 1000), 1000)).map(forma);
    return responde(una ? (pagina[0] ?? null) : pagina, 200, { "content-range": `${desde}-${desde + pagina.length - 1}/${total}` });
  });
  return { bd, peticiones, errores };
}
