// La API de Supabase devuelve como máximo 1.000 filas por petición, sin avisar
// de que faltan más. Esto pide las páginas que hagan falta hasta tenerlas todas.
// "crear" debe devolver una consulta nueva, con { count: "exact" } y un orden
// estable (que termine en una columna única), para no repetir ni saltar filas.
export async function leerTodo(crear, tam = 1000) {
  const filas = [];
  for (;;) {
    const { data, error, count } = await crear().range(filas.length, filas.length + tam - 1);
    if (error) return { data: null, error };
    filas.push(...data);
    const terminado = count == null ? data.length < tam : filas.length >= count;
    if (terminado || data.length === 0) return { data: filas, error: null };
  }
}
