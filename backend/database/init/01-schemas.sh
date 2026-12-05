#!/bin/sh
# Roda UMA vez, quando o volume do Postgres é criado (docker-entrypoint-initdb.d).
# Cria um usuário e um schema para cada microsserviço: cada serviço só enxerga e altera as próprias tabelas.
# As tabelas em si são criadas pelas migrations Flyway de cada serviço (services/*/src/main/resources/db/migration).
set -e

create_service_schema() {
  role="$1"; schema="$2"; password="$3"
  psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-SQL
    CREATE ROLE ${role} LOGIN PASSWORD '${password}';
    CREATE SCHEMA ${schema} AUTHORIZATION ${role};
    ALTER ROLE ${role} SET search_path = ${schema};
SQL
}

create_service_schema auth_svc     auth     "${AUTH_DB_PASSWORD:?defina AUTH_DB_PASSWORD}"
create_service_schema diary_svc    diary    "${DIARY_DB_PASSWORD:?defina DIARY_DB_PASSWORD}"
create_service_schema grimoire_svc grimoire "${GRIMOIRE_DB_PASSWORD:?defina GRIMOIRE_DB_PASSWORD}"
create_service_schema calendar_svc calendar "${CALENDAR_DB_PASSWORD:?defina CALENDAR_DB_PASSWORD}"

# Ninguém cria tabelas no schema public.
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" -c "REVOKE CREATE ON SCHEMA public FROM PUBLIC;"
