// Título, descripción e indexación de cada ruta. Lo usan el navegador (al
// cambiar de página) y scripts/prerender.mjs (para que ya venga en el HTML).
//
// Al estrenar dominio propio basta con definir VITE_SITE_URL en Vercel.
export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://issifiss.vercel.app").replace(/\/$/, "");

const DESCRIPCION =
  "Fisioterapia avanzada con ecografía en la misma consulta, en Fuenlabrada. Reserva tu cita online en menos de un minuto.";

export const PAGINAS_PUBLICAS = {
  "/": { titulo: "issifiss · Fisioterapia con ecografía en Fuenlabrada", descripcion: DESCRIPCION },
  "/reservar": {
    titulo: "Reservar cita de fisioterapia en Fuenlabrada · issifiss",
    descripcion: "Elige servicio, día y hora y pide tu cita de fisioterapia en Fuenlabrada. No hace falta crear una cuenta.",
  },
  "/aviso-legal": { titulo: "Aviso legal · issifiss", descripcion: "Datos del titular y condiciones de uso del sitio web de issifiss." },
  "/privacidad": {
    titulo: "Política de privacidad · issifiss",
    descripcion: "Qué datos personales y de salud trata issifiss, para qué, durante cuánto tiempo y cómo ejercer tus derechos.",
  },
  "/terminos": {
    titulo: "Términos y condiciones · issifiss",
    descripcion: "Condiciones para reservar, cambiar y cancelar citas online en issifiss, y uso de la cuenta de cliente.",
  },
};

const PRIVADAS = [
  ["/cancelar", "Tu cita"],
  ["/confirmar", "Confirmar cita"],
  ["/cuenta/login", "Iniciar sesión"],
  ["/cuenta/registro", "Crear cuenta"],
  ["/cuenta/recuperar", "Recuperar contraseña"],
  ["/cuenta/restablecer", "Nueva contraseña"],
  ["/cuenta", "Mi cuenta"],
  ["/admin/login", "Acceso al panel"],
  ["/admin/agenda", "Agenda"],
  ["/admin/citas/nueva", "Nueva cita"],
  ["/admin/citas", "Citas"],
  ["/admin/pacientes", "Pacientes"],
  ["/admin/ingresos", "Ingresos"],
  ["/admin/ajustes", "Ajustes"],
  ["/admin", "Panel"],
];

export function seoDe(pathname) {
  const ruta = pathname.replace(/\/+$/, "") || "/";
  const publica = PAGINAS_PUBLICAS[ruta];
  if (publica) return { ...publica, canonica: SITE_URL + (ruta === "/" ? "/" : ruta), indexar: true };
  const privada = PRIVADAS.find(([r]) => ruta === r || ruta.startsWith(`${r}/`));
  return { titulo: `${privada ? privada[1] : "Página no encontrada"} · issifiss`, descripcion: DESCRIPCION, canonica: null, indexar: false };
}

const escapar = (t) => t.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// Etiquetas para el <head> del HTML guardado.
export function etiquetasSeo(pathname) {
  const { titulo, descripcion, canonica, indexar } = seoDe(pathname);
  const t = escapar(titulo);
  const d = escapar(descripcion);
  return [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}" />`,
    `<meta name="robots" content="${indexar ? "index, follow, max-image-preview:large" : "noindex, nofollow"}" />`,
    canonica && `<link rel="canonical" href="${canonica}" />`,
    canonica && `<meta property="og:url" content="${canonica}" />`,
    `<meta property="og:title" content="${t}" />`,
    `<meta property="og:description" content="${d}" />`,
  ]
    .filter(Boolean)
    .join("\n    ");
}

function poner(selector, crear, atributo, valor) {
  let el = document.head.querySelector(selector);
  if (valor == null) {
    el?.remove();
    return;
  }
  if (!el) {
    el = crear();
    document.head.append(el);
  }
  el.setAttribute(atributo, valor);
}

export function aplicarSeo(pathname) {
  const { titulo, descripcion, canonica, indexar } = seoDe(pathname);
  const meta = (clave, nombre) => () => Object.assign(document.createElement("meta"), clave === "name" ? { name: nombre } : {});
  document.title = titulo;
  poner('meta[name="description"]', meta("name", "description"), "content", descripcion);
  poner('meta[name="robots"]', meta("name", "robots"), "content", indexar ? "index, follow, max-image-preview:large" : "noindex, nofollow");
  poner('link[rel="canonical"]', () => Object.assign(document.createElement("link"), { rel: "canonical" }), "href", canonica);
}
