#!/usr/bin/env bash
# Comprueba los permisos reales de la base de datos (quién puede leer y cambiar
# qué) en un Postgres vacío y desechable. NUNCA se conecta a Supabase.
#   PGHOST/PGPORT/PGUSER deben apuntar a un Postgres local con superusuario.
set -euo pipefail
cd "$(dirname "$0")/../.."
case "${PGHOST:-/tmp}" in /*|localhost|127.0.0.1) ;; *) echo "Solo contra un Postgres local"; exit 1 ;; esac
export PGOPTIONS="-c client_min_messages=warning"
psql -qX -d postgres -c "drop database if exists issifiss_pruebas" -c "create database issifiss_pruebas"
P="psql -qX -v ON_ERROR_STOP=1 -d issifiss_pruebas"
$P -f tests/db/base.sql
for f in schema schema_cuentas_clientes schema_ingresos schema_vincular_paciente_existente schema_franjas_atomico \
  schema_confirmar_cita schema_facturas schema_ocultar_token_confirmacion schema_seguridad schema_auditoria schema_auditoria schema_antibots schema_antibots; do
  $P -f "supabase/$f.sql" >/dev/null
done
$P -At -f tests/db/permisos.sql
psql -qX -d postgres -c "drop database issifiss_pruebas"
