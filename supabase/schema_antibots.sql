-- =====================================================================
-- ISSIFISS · Protección contra reservas masivas
-- -----------------------------------------------------------------------
-- Aplicar DESPUÉS de schema_auditoria.sql y ANTES de publicar la web y la
-- función crear-cita que lo usan. No borra ni cambia citas. Se puede repetir.
-- =====================================================================
begin;

-- Huella cifrada de la conexión desde la que se pidió la cita (no la IP): sirve
-- para ver en el panel que varias solicitudes vienen del mismo sitio y
-- cancelarlas juntas. NULL en las citas creadas desde el panel.
alter table citas add column if not exists origen text check (char_length(origen) <= 64);
grant select (origen) on citas to authenticated;
create index if not exists idx_citas_origen on citas (creado_en) where origen is not null;

create or replace function permitir_intento(p_clave text, p_max int, p_minutos int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  n int;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_clave, 0));
  delete from intentos where momento < now() - interval '2 days';
  -- La huella deja de ser útil pasado un mes: no se guarda más de lo necesario.
  update citas set origen = null where origen is not null and creado_en < now() - interval '30 days';
  select count(*) into n from intentos
  where clave = p_clave and momento > now() - make_interval(mins => p_minutos);
  if n >= p_max then
    return false;
  end if;
  insert into intentos (clave) values (p_clave);
  return true;
end;
$$;
revoke execute on function permitir_intento(text, int, int) from public, anon, authenticated;
grant execute on function permitir_intento(text, int, int) to service_role;

commit;
