-- Datos inventados: un admin (a), dos pacientes con cuenta (b, c) y una ficha
-- de invitado con el email de una cuenta sin verificar (d).
insert into auth.users values
  ('00000000-0000-0000-0000-00000000000a', 'admin@x.es', now(), now()),
  ('00000000-0000-0000-0000-00000000000b', 'ana@x.es', now(), now()),
  ('00000000-0000-0000-0000-00000000000c', 'berta@x.es', now(), now()),
  ('00000000-0000-0000-0000-00000000000d', 'invitado@x.es', now(), null);
insert into admins values ('00000000-0000-0000-0000-00000000000a');
delete from servicios;
insert into servicios (id, nombre, duracion_minutos, precio) values ('10000000-0000-0000-0000-000000000000', 'Sesión', 60, 40);
insert into pacientes (id, nombre, email, user_id, notas_generales) values
  ('20000000-0000-0000-0000-00000000000b', 'Ana', 'ana@x.es', '00000000-0000-0000-0000-00000000000b', 'nota de Ana'),
  ('20000000-0000-0000-0000-00000000000c', 'Berta', 'berta@x.es', '00000000-0000-0000-0000-00000000000c', 'nota de Berta'),
  ('20000000-0000-0000-0000-00000000000d', 'Invitado', 'invitado@x.es', null, 'nota de invitado');
insert into citas (id, paciente_id, servicio_id, fecha_hora_inicio, fecha_hora_fin, estado, precio) values
  ('30000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000000', now() - interval '1 day', now() - interval '23 hours', 'completada', 40),
  ('30000000-0000-0000-0000-00000000000c', '20000000-0000-0000-0000-00000000000c', '10000000-0000-0000-0000-000000000000', now() + interval '1 day', now() + interval '25 hours', 'confirmada', 40),
  ('30000000-0000-0000-0000-0000000000bb', '20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000000', now() - interval '3 days', now() - interval '71 hours', 'completada', 35);
insert into datos_facturacion (nombre, profesion, nif, colegiado, direccion) values ('F', 'F', '0T', '1', 'C');

-- quien, qué hace, resultado esperado ('ERROR' = debe rechazarse).
create temp table pruebas (n serial, quien text, que text, sql text, esperado text);
insert into pruebas (quien, que, sql, esperado) values
  ('anon', 'ver servicios activos', 'select count(*) from servicios', '1'),
  ('anon', 'ver horas ocupadas (sin saber de quién)', 'select count(*) from franjas_ocupadas', '1'),
  ('anon', 'leer pacientes', 'select count(*) from pacientes', 'ERROR'),
  ('anon', 'leer citas', 'select count(id) from citas', 'ERROR'),
  ('anon', 'leer facturas', 'select count(*) from facturas', 'ERROR'),
  ('anon', 'leer el NIF y domicilio del fisio', 'select nif from datos_facturacion', 'ERROR'),
  ('anon', 'leer la lista de administradores', 'select count(*) from admins', 'ERROR'),
  ('anon', 'crear una cita a mano', $q$insert into citas (paciente_id, servicio_id, fecha_hora_inicio, fecha_hora_fin) values ('20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000000', now(), now() + interval '1 hour')$q$, 'ERROR'),
  ('anon', 'borrar horas ocupadas', 'delete from franjas_ocupadas', 'ERROR'),
  ('anon', 'cambiar precios', 'update servicios set precio = 0', 'ERROR'),
  ('anon', 'emitir facturas', $q$select crear_factura('30000000-0000-0000-0000-00000000000b', 'bizum', '1X')$q$, 'ERROR'),
  ('anon', 'vaciar el límite de intentos', $q$select permitir_intento('k', 1, 1)$q$, 'ERROR'),
  ('anon', 'leer la huella de conexión de las citas', 'select origen from citas', 'ERROR'),
  ('anon', 'leer reservas a la espera de código', 'select count(*) from verificaciones', 'ERROR'),
  ('anon', 'comprobar códigos saltándose el límite', $q$select comprobar_codigo('40000000-0000-0000-0000-000000000001', 'x')$q$, 'ERROR'),
  ('b', 'leer reservas a la espera de código', 'select count(*) from verificaciones', 'ERROR'),
  ('b', 'ver solo su ficha', 'select string_agg(nombre, $$,$$) from pacientes', 'Ana'),
  ('b', 'ver solo sus citas', 'select count(id) from citas', '2'),
  ('b', 'ver la cita de otra persona por su id', $q$select count(id) from citas where id = '30000000-0000-0000-0000-00000000000c'$q$, '0'),
  ('b', 'editar la ficha de otra persona', $q$with x as (update pacientes set telefono = '1' where id = '20000000-0000-0000-0000-00000000000c' returning 1) select count(*) from x$q$, '0'),
  ('b', 'editar su teléfono', $q$with x as (update pacientes set telefono = '600' returning 1) select count(*) from x$q$, '1'),
  ('b', 'cambiar sus notas clínicas', $q$update pacientes set notas_generales = 'x' where user_id = auth.uid()$q$, 'ERROR'),
  ('b', 'quedarse con la ficha de un invitado', $q$with x as (update pacientes set user_id = auth.uid() where email = 'invitado@x.es' returning 1) select count(*) from x$q$, '0'),
  ('b', 'confirmarse su propia cita', $q$with x as (update citas set estado = 'confirmada' returning id) select count(*) from x$q$, '0'),
  ('b', 'leer el enlace de confirmación del fisio', 'select token_confirmacion from citas limit 1', 'ERROR'),
  ('b', 'hacerse administrador', 'insert into admins values (auth.uid())', 'ERROR'),
  ('b', 'emitir una factura', $q$select crear_factura('30000000-0000-0000-0000-00000000000b', 'bizum', '1X')$q$, 'ERROR'),
  ('b', 'leer el NIF y domicilio del fisio', 'select count(*) from datos_facturacion', '0'),
  ('b', 'cambiar los datos de facturación', $q$insert into datos_facturacion (id, nombre, profesion, nif, colegiado, direccion) values (true, 'x', 'x', 'x', 'x', 'x') on conflict (id) do update set nif = 'x'$q$, 'ERROR'),
  ('b', 'cambiar el horario', $q$select reemplazar_franjas_dia(1, '[]')$q$, 'ERROR'),
  ('d', 'adoptar una ficha sin haber verificado el email', 'select coalesce((claim_paciente_by_email()).nombre, $$nada$$)', 'nada'),
  ('a', 'ver a todos los pacientes', 'select count(*) from pacientes', '3'),
  ('a', 'leer sus datos de facturación', 'select nif from datos_facturacion', '0T'),
  ('a', 'cambiar sus datos de facturación', $q$with x as (update datos_facturacion set nif = '1T' returning nif) select nif from x$q$, '1T'),
  ('a', 'tener dos emisores a la vez', $q$insert into datos_facturacion values (false, 'x', 'x', 'x', 'x', 'x')$q$, 'ERROR'),
  ('a', 'facturar una sesión sin completar', $q$select crear_factura('30000000-0000-0000-0000-00000000000c', 'bizum', '1X')$q$, 'ERROR'),
  ('a', 'facturar con el precio guardado y el año de Madrid', $q$select (f).numero || ' ' || (f).importe from (select crear_factura('30000000-0000-0000-0000-0000000000bb', 'bizum', ' 1x ') f) t$q$, to_char(now() at time zone 'Europe/Madrid', 'YYYY') || '-001 35.00'),
  ('a', 'facturar dos veces la misma sesión', $q$select crear_factura('30000000-0000-0000-0000-00000000000b', 'bizum', '1X'), crear_factura('30000000-0000-0000-0000-00000000000b', 'bizum', '1X')$q$, 'ERROR'),
  ('a', 'editar una factura emitida', 'update facturas set importe = 1', 'ERROR'),
  ('a', 'borrar una factura emitida', 'delete from facturas', 'ERROR');
grant select on pruebas to anon, authenticated;

create function pg_temp.probar(p pruebas) returns text language plpgsql as $$
declare
  r text;
begin
  begin
    perform set_config('prueba.uid', case when length(p.quien) = 1 then '00000000-0000-0000-0000-00000000000' || p.quien else '' end, true);
    execute format('set local role %I', case when p.quien = 'anon' then 'anon' else 'authenticated' end);
    if p.sql ~* '^\s*(select|with)' then execute p.sql into r; else execute p.sql; r := 'HECHO'; end if;
    raise exception using errcode = 'P0999', message = coalesce(r, 'NULL'); -- deshace lo que haya cambiado
  exception
    when sqlstate 'P0999' then r := sqlerrm;
    when others then r := 'ERROR';
  end;
  reset role;
  return r;
end $$;

create temp table resultado as select p.*, pg_temp.probar(p) as obtenido from pruebas p order by n;
select case when obtenido = esperado then 'ok   ' else 'FALLA' end || ' ' || quien || ': ' || que
  || case when obtenido = esperado then '' else ' (esperado ' || esperado || ', obtenido ' || obtenido || ')' end from resultado order by n;
do $$ declare f int; begin
  select count(*) into f from resultado where obtenido is distinct from esperado;
  if f > 0 then raise exception '% pruebas de permisos han fallado', f; end if;
end $$;

-- Límite de intentos: deja pasar 3, corta el resto, no mezcla claves y olvida
-- las huellas de conexión de hace más de un mes.
update citas set origen = 'abc', creado_en = now() - interval '40 days' where id = '30000000-0000-0000-0000-00000000000b';
update citas set origen = 'abc' where id = '30000000-0000-0000-0000-00000000000c';
do $$
declare
  pasan int;
begin
  select count(*) filter (where permitir_intento('ataque', 3, 60)) into pasan from generate_series(1, 50);
  if pasan <> 3 then raise exception 'el límite deja pasar % de 50', pasan; end if;
  if not permitir_intento('otra', 3, 60) then raise exception 'un ataque bloquea a otra persona'; end if;
  update intentos set momento = now() - interval '61 minutes';
  if not permitir_intento('ataque', 3, 60) then raise exception 'el límite no caduca'; end if;
  if (select count(*) from citas where origen is not null) <> 1 then raise exception 'no se borran las huellas antiguas'; end if;
end $$;
select 'ok    límite de intentos';

-- Código por email: la hora queda guardada, no se puede adivinar ni reutilizar.
do $$
declare
  a uuid := '40000000-0000-0000-0000-000000000001';
  b uuid := '40000000-0000-0000-0000-000000000002';
  t timestamptz := now() + interval '10 days';
  antes int := (select count(*) from franjas_ocupadas);
  r jsonb;
begin
  if not retener_hueco(a, 'bueno', '{"email":"x@x.es","nombre":"X"}', t, t + interval '1 hour', 10) then raise exception 'no retiene un hueco libre'; end if;
  if (select count(*) from franjas_ocupadas) <> antes + 1 then raise exception 'la hora retenida no sale ocupada'; end if;
  if retener_hueco(b, 'c', '{}', t + interval '30 minutes', t + interval '90 minutes', 10) then raise exception 'dos personas retienen la misma hora'; end if;
  for i in 1..4 loop
    r := comprobar_codigo(a, 'malo');
    if r ->> 'estado' <> 'mal' or (r ->> 'quedan')::int <> 5 - i then raise exception 'intento %: %', i, r; end if;
  end loop;
  if comprobar_codigo(a, 'malo') ->> 'estado' <> 'caducada' then raise exception 'permite más de 5 intentos'; end if;
  if comprobar_codigo(a, 'bueno') ->> 'estado' <> 'caducada' then raise exception 'vale tras 5 fallos'; end if;
  if (select count(*) from franjas_ocupadas) <> antes then raise exception 'no libera la hora'; end if;

  perform retener_hueco(b, 'bueno', '{"email":"x@x.es","nombre":"X"}', t, t + interval '1 hour', 10);
  if renovar_codigo(b, 'dos', 10) ->> 'email' <> 'x@x.es' or renovar_codigo(b, 'tres', 10) ->> 'estado' <> 'bien' then raise exception 'no renueva'; end if;
  if renovar_codigo(b, 'cuatro', 10) ->> 'estado' <> 'limite' then raise exception 'reenvía sin límite'; end if;
  if comprobar_codigo(b, 'dos') ->> 'estado' <> 'mal' then raise exception 'vale un código antiguo'; end if;
  r := comprobar_codigo(b, 'tres');
  if r ->> 'estado' <> 'bien' or r #>> '{datos,nombre}' <> 'X' then raise exception 'no acepta el bueno: %', r; end if;
  if comprobar_codigo(b, 'tres') ->> 'estado' <> 'caducada' then raise exception 'el código se puede reutilizar'; end if;

  perform retener_hueco(a, 'bueno', '{}', t, t + interval '1 hour', 10);
  update verificaciones set caduca = now() - interval '1 second';
  if comprobar_codigo(a, 'bueno') ->> 'estado' <> 'caducada' or (select count(*) from franjas_ocupadas) <> antes then raise exception 'no caduca'; end if;
  perform permitir_intento('limpieza', 9, 1);
  if exists (select 1 from verificaciones) then raise exception 'quedan datos personales caducados'; end if;
end $$;
select 'ok    código por email';
