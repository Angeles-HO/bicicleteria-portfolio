#!/bin/sh
set -e

DB_HOST="${DB_HOST:-postgres}"
DB_PORT="${DB_PORT:-5432}"
DB_NAME="${DB_NAME:-bicicleteria}"
DB_USER="${DB_USER:-bicicleteria}"
DB_PASSWORD="${DB_PASSWORD:-}"
export PGPASSWORD="${PGPASSWORD:-$DB_PASSWORD}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
MIGRATIONS_DIR="${MIGRATIONS_DIR:-$SCRIPT_DIR/database/migrations}"
SEEDS_DIR="${SEEDS_DIR:-$SCRIPT_DIR/database/seeds}"

echo "==> Esperando a que PostgreSQL esté listo en $DB_HOST:$DB_PORT..."

MAX_RETRIES=30
RETRY=0
until pg_isready -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" > /dev/null 2>&1; do
    RETRY=$((RETRY + 1))
    if [ "$RETRY" -ge "$MAX_RETRIES" ]; then
        echo "ERROR: PostgreSQL no respondió después de $MAX_RETRIES intentos."
        exit 1
    fi
    echo "    Intento $RETRY/$MAX_RETRIES — reintentando en 2s..."
    sleep 2
done

echo "==> PostgreSQL listo."

run_sql_dir() {
    dir="$1"
    label="$2"
    if [ ! -d "$dir" ]; then
        echo "    Directorio $dir no encontrado, saltando $label."
        return
    fi
    for f in "$dir"/*.sql; do
        [ -f "$f" ] || continue
        echo "    Ejecutando $label: $(basename "$f")"
        psql -h "$DB_HOST" -p "$DB_PORT" -U "$DB_USER" -d "$DB_NAME" -f "$f" --set ON_ERROR_STOP=1
    done
}

echo "==> Ejecutando migraciones..."
run_sql_dir "$MIGRATIONS_DIR" "migración"

echo "==> Ejecutando seeds..."
run_sql_dir "$SEEDS_DIR" "seed"

echo "==> Base de datos inicializada correctamente."
