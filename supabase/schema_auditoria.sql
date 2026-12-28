-- =====================================================================
-- ISSIFISS · Correcciones de la auditoría integral (28/12/2026)
-- -----------------------------------------------------------------------
-- Aplicar DESPUÉS de schema_seguridad.sql y ANTES de publicar la web que
-- lee "datos_facturacion". No borra ni cambia ningún dato existente y se
-- puede ejecutar varias veces.
-- =====================================================================
begin;

-- 1. Datos del emisor de las facturas. Antes estaban escritos en el código de
--    la web, así que cualquiera podía descargar el NIF y el domicilio.
create table if not exists datos_facturacion (
  id boolean primary key default true check (id),  -- una sola fila
  nombre text not null check (char_length(nombre) between 1 and 120),
  profesion text not null check (char_length(profesion) between 1 and 80),
  nif text not null check (char_length(nif) between 1 and 20),
  colegiado text not null check (char_length(colegiado) between 1 and 30),
  direccion text not null check (char_length(direccion) between 1 and 200)
);
alter table datos_facturacion enable row level security;
revoke all on datos_facturacion from public, anon, authenticated;
grant select, insert, update on datos_facturacion to authenticated;
drop policy if exists "datos_facturacion_admin" on datos_facturacion;
create policy "datos_facturacion_admin" on datos_facturacion for all to authenticated
  using ((select is_admin())) with check ((select is_admin()));

-- 2. crear_factura(): solo sesiones completadas, y con la fecha y el año de
--    Madrid. En UTC, una factura hecha el 1 de enero a las 00:30 salía con
--    fecha y numeración del año anterior.
create or replace function crear_factura(p_cita_id uuid, p_forma_pago text, p_dni_cliente text)
returns facturas
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  v_anio text := to_char(v_hoy, 'YYYY');
  v_cita record;
  v_siguiente int;
  v_factura facturas;
begin
  if is_admin() is not true then
    raise exception 'No autorizado' using errcode = '42501';
  end if;
  if p_forma_pago is null or p_forma_pago not in ('bizum', 'transferencia', 'efectivo') then
    raise exception 'Forma de pago no válida';
  end if;
  if p_dni_cliente is null or btrim(p_dni_cliente) = '' then
    raise exception 'Falta el DNI/NIF del cliente';
  end if;

  select c.paciente_id, c.estado, p.nombre as cliente, s.nombre as concepto, coalesce(c.precio, s.precio) as importe
    into v_cita
    from citas c
    join pacientes p on p.id = c.paciente_id
    join servicios s on s.id = c.servicio_id
    where c.id = p_cita_id;

  if not found then
    raise exception 'Cita no encontrada';
  end if;
  if v_cita.estado <> 'completada' then
    raise exception 'Solo se puede facturar una sesión completada';
  end if;
  if v_cita.importe is null then
    raise exception 'Esta sesión no tiene un precio asignado';
  end if;

  insert into facturas_contador (anio, siguiente) values (v_anio, 1) on conflict (anio) do nothing;
  -- El UPDATE bloquea la fila del año: dos facturas a la vez no repiten número.
  -- Si el INSERT de abajo falla, se deshace también esto y no queda hueco.
  update facturas_contador set siguiente = siguiente + 1 where anio = v_anio returning siguiente - 1 into v_siguiente;

  insert into facturas (numero, cita_id, paciente_id, fecha, concepto, importe, forma_pago, nombre_cliente, dni_cliente)
  values (v_anio || '-' || lpad(v_siguiente::text, 3, '0'), p_cita_id, v_cita.paciente_id, v_hoy, v_cita.concepto,
          v_cita.importe, p_forma_pago, v_cita.cliente, btrim(upper(p_dni_cliente)))
  returning * into v_factura;

  update pacientes set dni = btrim(upper(p_dni_cliente))
    where id = v_cita.paciente_id and (dni is null or btrim(dni) = '');

  return v_factura;
end;
$$;
revoke execute on function crear_factura(uuid, text, text) from public, anon;
grant execute on function crear_factura(uuid, text, text) to authenticated;

-- 3. Rendimiento: índice para la clave foránea y auth.uid() evaluado una vez
--    por consulta en lugar de una por fila (mismas reglas de acceso).
create index if not exists idx_citas_servicio on citas (servicio_id);
alter policy "pacientes_propio_select" on pacientes using (user_id = (select auth.uid()));
alter policy "pacientes_propio_insert" on pacientes with check (user_id = (select auth.uid()));
alter policy "pacientes_propio_update" on pacientes
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
alter policy "citas_propias_select" on citas
  using (paciente_id in (select id from pacientes where user_id = (select auth.uid())));
alter policy "facturas_propias_select" on facturas
  using (paciente_id in (select id from pacientes where user_id = (select auth.uid())));

commit;
