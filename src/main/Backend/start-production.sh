#!/bin/sh
set -e

auto_migrate="$(printf '%s' "${AUTO_MIGRATE:-false}" | tr '[:upper:]' '[:lower:]')"

case "$auto_migrate" in
    1|true|yes)
        echo "==> AUTO_MIGRATE habilitado. Ejecutando migraciones y seeds..."
        /bin/sh ./src/main/Backend/migrate_database.sh
        ;;
    *)
        echo "==> AUTO_MIGRATE deshabilitado. Iniciando aplicacion sin migraciones automaticas."
        ;;
esac

exec node src/main/Backend/server.js