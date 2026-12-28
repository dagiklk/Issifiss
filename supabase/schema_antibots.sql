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

-- Reservas a la espera del código enviado por email. Mientras no caducan, su
-- hora sale ocupada. Contienen datos personales: se borran al usarse o caducar.
create table if not exists verificaciones (
  id uuid primary key,
  codigo text not null,            -- cifrado, nunca las 6 cifras
  intentos int not null default 0,
  envios int not null default 1,
  datos jsonb not null,
  fecha_hora_inicio timestamptz not null,
  fecha_hora_fin timestamptz not null check (fecha_hora_fin > fecha_hora_inicio),
  caduca timestamptz not null,
  creado_en timestamptz not null default now()
);
alter table verificaciones enable row level security;
revoke all on verificaciones from public, anon, authenticated;
grant select, delete on verificaciones to service_role;

create or replace view franjas_ocupadas as
  select fecha_hora_inicio, fecha_hora_fin from citas where estado in ('pendiente', 'confirmada')
  union all
  select fecha_hora_inicio, fecha_hora_fin from verificaciones where caduca > now();
revoke all on franjas_ocupadas from public, anon, authenticated;
grant select on franjas_ocupadas to anon, authenticated, service_role;

create or replace function retener_hueco(p_id uuid, p_codigo text, p_datos jsonb, p_inicio timestamptz, p_fin timestamptz, p_minutos int)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('retener_hueco', 0)); -- de uno en uno: dos personas no retienen la misma hora
  delete from verificaciones where caduca < now();
  if exists (select 1 from franjas_ocupadas where fecha_hora_inicio < p_fin and fecha_hora_fin > p_inicio) then
    return false;
  end if;
  insert into verificaciones (id, codigo, datos, fecha_hora_inicio, fecha_hora_fin, caduca)
  values (p_id, p_codigo, p_datos, p_inicio, p_fin, now() + make_interval(mins => p_minutos));
  return true;
end $$;

-- 5 intentos en total. Al acertar, la reserva se borra: el código no se repite.
create or replace function comprobar_codigo(p_id uuid, p_codigo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v verificaciones;
begin
  select * into v from verificaciones where id = p_id and caduca > now() for update;
  if not found or v.intentos >= 5 then return jsonb_build_object('estado', 'caducada'); end if;
  if v.codigo <> p_codigo then
    update verificaciones set intentos = intentos + 1 where id = p_id;
    if v.intentos + 1 >= 5 then
      delete from verificaciones where id = p_id;
      return jsonb_build_object('estado', 'caducada');
    end if;
    return jsonb_build_object('estado', 'mal', 'quedan', 4 - v.intentos);
  end if;
  delete from verificaciones where id = p_id;
  return jsonb_build_object('estado', 'bien', 'datos', v.datos);
end $$;

create or replace function renovar_codigo(p_id uuid, p_codigo text, p_minutos int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v verificaciones;
begin
  select * into v from verificaciones where id = p_id and caduca > now() for update;
  if not found then return jsonb_build_object('estado', 'caducada'); end if;
  if v.envios >= 3 then return jsonb_build_object('estado', 'limite'); end if;
  update verificaciones set codigo = p_codigo, envios = envios + 1, caduca = now() + make_interval(mins => p_minutos) where id = p_id;
  return jsonb_build_object('estado', 'bien', 'email', v.datos ->> 'email', 'nombre', v.datos ->> 'nombre');
end $$;

revoke execute on function retener_hueco(uuid, text, jsonb, timestamptz, timestamptz, int) from public, anon, authenticated;
revoke execute on function comprobar_codigo(uuid, text) from public, anon, authenticated;
revoke execute on function renovar_codigo(uuid, text, int) from public, anon, authenticated;
grant execute on function retener_hueco(uuid, text, jsonb, timestamptz, timestamptz, int) to service_role;
grant execute on function comprobar_codigo(uuid, text) to service_role;
grant execute on function renovar_codigo(uuid, text, int) to service_role;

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
  delete from verificaciones where caduca < now();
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
