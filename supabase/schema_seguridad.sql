-- =====================================================================
-- ISSIFISS · Refuerzo de seguridad (auditoría OWASP, 27/12/2026)
-- Se puede ejecutar varias veces. No borra ni modifica datos existentes.
-- =====================================================================
begin;

-- 1. La vista pública "franjas_ocupadas" es una vista simple y Postgres la
--    hace ACTUALIZABLE: al ejecutarse con los permisos de su dueño (se salta
--    RLS), cualquier visitante podía borrar o mover citas a través de ella.
revoke all on franjas_ocupadas from public, anon, authenticated;
grant select on franjas_ocupadas to anon, authenticated;

-- 2. Mínimo privilegio en tablas. RLS sigue siendo la barrera principal; esto
--    es la segunda, para que un fallo en una política no lo exponga todo.
revoke all on admins, facturas_contador from public, anon, authenticated;
revoke all on pacientes, citas, bonos, facturas from public, anon;
revoke all on servicios, disponibilidad from public, anon;
grant select on servicios, disponibilidad to anon;
revoke truncate, references, trigger on pacientes, citas, bonos, facturas, servicios, disponibilidad from authenticated;
-- Una factura emitida no se edita ni se borra: solo la crea crear_factura().
revoke insert, update, delete on facturas from authenticated;

-- 3. Las funciones con privilegios elevados no son para visitantes.
revoke execute on function is_admin() from public, anon;
revoke execute on function crear_factura(uuid, text, text) from public, anon;
revoke execute on function reemplazar_franjas_dia(int, jsonb) from public, anon;
revoke execute on function claim_paciente_by_email() from public, anon;
grant execute on function is_admin() to authenticated;

-- Lo que se cree a partir de ahora nace cerrado para visitantes.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke execute on functions from anon;
alter default privileges revoke execute on functions from public;

-- 4. Un paciente edita sus datos de contacto, no su historial. La política
--    "pacientes_propio_update" filtra filas, no columnas: podía reescribir
--    las notas clínicas del fisio o la fecha de su consentimiento.
create or replace function proteger_ficha_paciente()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  -- Solo afecta a llamadas directas de clientes. Las funciones security
  -- definer y la service role no se ejecutan con el rol "authenticated".
  if current_user <> 'authenticated' or is_admin() then
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.notas_generales := null;
    new.email := auth.jwt() ->> 'email';
    new.fecha_alta := now();
    return new;
  end if;
  if (new.id, new.user_id, new.email, new.fecha_alta, new.notas_generales, new.consentimiento_rgpd, new.consentimiento_fecha)
     is distinct from
     (old.id, old.user_id, old.email, old.fecha_alta, old.notas_generales, old.consentimiento_rgpd, old.consentimiento_fecha) then
    raise exception 'No puedes modificar ese dato' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_ficha_paciente on pacientes;
create trigger proteger_ficha_paciente
  before insert or update on pacientes
  for each row execute function proteger_ficha_paciente();

-- 5. Adoptar la ficha de un invitado exige haber demostrado que el email es
--    tuyo. Con la confirmación por email desactivada en Supabase, "confirmado"
--    se rellena solo; confirmation_sent_at solo existe si se envió el correo.
create or replace function claim_paciente_by_email()
returns pacientes
language plpgsql
security definer
set search_path = public
as $$
declare
  resultado pacientes;
  mi_email text;
begin
  select email into mi_email from auth.users
  where id = auth.uid() and email_confirmed_at is not null and confirmation_sent_at is not null;
  if mi_email is null then
    return null;
  end if;

  update pacientes
  set user_id = auth.uid()
  where id = (
    select id from pacientes
    where user_id is null and lower(email) = lower(mi_email)
    order by fecha_alta desc
    limit 1
  )
  and not exists (select 1 from pacientes where user_id = auth.uid())
  returning * into resultado;

  return resultado;
end;
$$;

-- 6. Límite de intentos para las funciones públicas (reservar, cancelar...).
--    Las claves llegan ya cifradas (hash): aquí no se guardan IPs ni emails.
create table if not exists intentos (
  id bigint generated always as identity primary key,
  clave text not null,
  momento timestamptz not null default now()
);
create index if not exists idx_intentos on intentos (clave, momento);
alter table intentos enable row level security;
revoke all on intentos from public, anon, authenticated;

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

-- 7. Longitudes máximas (NOT VALID: no revisa lo que ya hay guardado).
alter table pacientes drop constraint if exists pacientes_longitudes;
alter table pacientes add constraint pacientes_longitudes check (
  char_length(nombre) <= 120 and char_length(coalesce(telefono, '')) <= 30 and
  char_length(coalesce(email, '')) <= 254 and char_length(coalesce(dni, '')) <= 20
) not valid;
alter table citas drop constraint if exists citas_notas_longitud;
alter table citas add constraint citas_notas_longitud check (char_length(coalesce(notas, '')) <= 5000) not valid;

commit;
