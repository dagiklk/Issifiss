// Lecturas públicas (servicios activos) con un fetch normal: evita descargar la
// librería de Supabase solo para pintar la portada. Mismos permisos: RLS.
const URL_BASE = import.meta.env.VITE_SUPABASE_URL;
const CLAVE = import.meta.env.VITE_SUPABASE_ANON_KEY;

export async function leerServicios() {
  const r = await fetch(`${URL_BASE}/rest/v1/servicios?select=*&activo=eq.true&order=precio.asc`, {
    headers: { apikey: CLAVE, Authorization: `Bearer ${CLAVE}` },
  });
  return r.ok ? r.json() : [];
}
