#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
TERMINAL_EMULATOR=""
CHECK_ONLY="false"
BACKEND_PORT="3000"
FRONTEND_PORT="5173"
DB_PORT_LOCAL="5433"

if [ "${1:-}" = "--check" ]; then
  CHECK_ONLY="true"
fi

log_info() {
  echo "[INFO] $*"
}

log_warn() {
  echo "[WARN] $*"
}

log_error() {
  echo "[ERROR] $*" >&2
}

strip_v_prefix() {
  local value="$1"
  echo "${value#v}"
}

get_node_required_from_nvmrc() {
  [ -f "$SCRIPT_DIR/.nvmrc" ] || return 1
  tr -d '[:space:]' < "$SCRIPT_DIR/.nvmrc"
}

get_node_required_from_package_json_engines() {
  [ -f "$SCRIPT_DIR/package.json" ] || return 1
  sed -nE 's/.*"node"[[:space:]]*:[[:space:]]*"[>=^~ ]*([0-9]+\.[0-9]+\.[0-9]+)".*/\1/p' "$SCRIPT_DIR/package.json" | head -n1
}

version_gte() {
  local current="$1"
  local minimum="$2"
  [ "$(printf '%s\n' "$minimum" "$current" | sort -V | head -n1)" = "$minimum" ]
}

detect_terminal_emulator() {
  if command -v gnome-terminal >/dev/null 2>&1; then
    echo "gnome-terminal"
    return
  fi

  if command -v konsole >/dev/null 2>&1; then
    echo "konsole"
    return
  fi

  if command -v xfce4-terminal >/dev/null 2>&1; then
    echo "xfce4-terminal"
    return
  fi

  if command -v xterm >/dev/null 2>&1; then
    echo "xterm"
    return
  fi

  return 1
}

command_exists() {
  command -v "$1" >/dev/null 2>&1
}

is_port_listening() {
  local port="$1"

  if command_exists lsof; then
    lsof -iTCP:"$port" -sTCP:LISTEN -P -n >/dev/null 2>&1
    return
  fi

  if command_exists ss; then
    ss -ltn | awk -v port=":$port" 'NR > 1 && index($4, port) { found = 1; exit } END { exit(found ? 0 : 1) }'
    return
  fi

  log_warn "No se encontro lsof ni ss para validar el puerto $port; se asume libre"
  return 1
}

compose_service_container_id() {
  docker compose ps -aq "$1" 2>/dev/null | head -n1
}

compose_service_running() {
  docker compose ps --status running --services 2>/dev/null | grep -qx "$1"
}

compose_service_completed_successfully() {
  local container_id=""
  local status=""
  local exit_code=""

  container_id="$(compose_service_container_id "$1")"
  [ -n "$container_id" ] || return 1

  status="$(docker inspect -f '{{.State.Status}}' "$container_id" 2>/dev/null || true)"
  exit_code="$(docker inspect -f '{{.State.ExitCode}}' "$container_id" 2>/dev/null || true)"

  [ "$status" = "exited" ] && [ "$exit_code" = "0" ]
}

wait_for_compose_service_ready() {
  local service="$1"
  local container_id=""
  local status=""
  local attempt=""

  container_id="$(compose_service_container_id "$service")"
  if [ -z "$container_id" ]; then
    log_error "No se encontro contenedor para el servicio $service"
    exit 1
  fi

  for attempt in $(seq 1 30); do
    status="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container_id" 2>/dev/null || true)"

    case "$status" in
      healthy|running)
        log_info "Servicio $service listo ($status)"
        return
        ;;
      unhealthy|dead|exited)
        log_error "Servicio $service en estado $status"
        exit 1
        ;;
    esac

    sleep 2
  done

  log_error "Timeout esperando al servicio $service"
  exit 1
}

wait_for_compose_service_completion() {
  local service="$1"
  local container_id=""
  local status=""
  local exit_code=""
  local attempt=""

  container_id="$(compose_service_container_id "$service")"
  if [ -z "$container_id" ]; then
    log_error "No se encontro contenedor para el servicio $service"
    exit 1
  fi

  for attempt in $(seq 1 30); do
    status="$(docker inspect -f '{{.State.Status}}' "$container_id" 2>/dev/null || true)"
    exit_code="$(docker inspect -f '{{.State.ExitCode}}' "$container_id" 2>/dev/null || true)"

    if [ "$status" = "exited" ] && [ "$exit_code" = "0" ]; then
      log_info "Servicio $service completado correctamente"
      return
    fi

    if [ "$status" = "exited" ] && [ "$exit_code" != "0" ]; then
      log_error "Servicio $service termino con codigo $exit_code"
      exit 1
    fi

    sleep 2
  done

  log_error "Timeout esperando a que $service complete"
  exit 1
}

ensure_docker_dependencies() {
  local runtime_services=()

  if ! command_exists docker; then
    log_error "Docker no esta instalado o no esta en PATH"
    exit 1
  fi

  if ! docker compose version >/dev/null 2>&1; then
    log_error "docker compose no esta disponible"
    exit 1
  fi

  if compose_service_running postgres; then
    log_info "Servicio Docker postgres ya activo. Se omite"
  else
    runtime_services+=(postgres)
  fi

  if compose_service_running redis; then
    log_info "Servicio Docker redis ya activo. Se omite"
  else
    runtime_services+=(redis)
  fi

  if [ "${#runtime_services[@]}" -gt 0 ]; then
    log_info "Levantando servicios Docker faltantes: ${runtime_services[*]}"
    (cd "$SCRIPT_DIR" && docker compose up -d "${runtime_services[@]}")
  fi

  wait_for_compose_service_ready postgres
  wait_for_compose_service_ready redis

  if compose_service_completed_successfully migrate; then
    log_info "Migraciones ya aplicadas. Se omite migrate"
  else
    log_info "Ejecutando migraciones con Docker Compose..."
    (cd "$SCRIPT_DIR" && docker compose up migrate)
    wait_for_compose_service_completion migrate
  fi
}

start_if_port_free() {
  local port="$1"
  local title="$2"
  local cmd="$3"
  local label="$4"

  if is_port_listening "$port"; then
    log_info "$label ya esta ejecutandose en el puerto $port. Se omite"
    return 1
  fi

  open_terminal "$title" "$cmd"
  return 0
}

run_preflight_checks() {
  local node_required_nvm=""
  local node_required_pkg=""
  local node_required=""
  local node_current=""
  local npm_current=""
  local npm_lockfile_version=""
  local ignore_scripts_value=""

  log_info "========== PRECHECK setup-dev.sh =========="

  if [ ! -f "$SCRIPT_DIR/package.json" ]; then
    log_error "No se encontro package.json en $SCRIPT_DIR"
    exit 1
  fi

  if ! command -v node >/dev/null 2>&1; then
    log_error "Node no esta instalado o no esta en PATH"
    exit 1
  fi

  if ! command -v npm >/dev/null 2>&1; then
    log_error "npm no esta instalado o no esta en PATH"
    exit 1
  fi

  if ! command -v jq >/dev/null 2>&1; then
    log_warn "jq no esta instalado; se omite validacion fina de scripts npm"
  else
    if ! jq -e '.scripts["backend:dev"] and .scripts["frontend:dev"]' "$SCRIPT_DIR/package.json" >/dev/null; then
      log_error "Faltan scripts backend:dev o frontend:dev en package.json"
      exit 1
    fi
  fi

  if [ ! -d "$SCRIPT_DIR/src/main/Backend" ]; then
    log_error "No se encontro src/main/Backend"
    exit 1
  fi

  if [ ! -d "$SCRIPT_DIR/src/main/Frontend/app" ]; then
    log_error "No se encontro src/main/Frontend/app"
    exit 1
  fi

  TERMINAL_EMULATOR="$(detect_terminal_emulator || true)"
  if [ -z "$TERMINAL_EMULATOR" ]; then
    log_error "No se encontro un emulador de terminal compatible (gnome-terminal, konsole, xfce4-terminal o xterm)"
    exit 1
  fi

  node_required_nvm="$(get_node_required_from_nvmrc || true)"
  node_required_pkg="$(get_node_required_from_package_json_engines || true)"

  if [ -n "$node_required_nvm" ]; then
    node_required="$(strip_v_prefix "$node_required_nvm")"
  else
    node_required="$node_required_pkg"
  fi

  node_current="$(strip_v_prefix "$(node -v)")"
  npm_current="$(strip_v_prefix "$(npm -v)")"

  if [ -f "$SCRIPT_DIR/package-lock.json" ]; then
    npm_lockfile_version="$(sed -nE 's/.*"lockfileVersion"[[:space:]]*:[[:space:]]*([0-9]+).*/\1/p' "$SCRIPT_DIR/package-lock.json" | head -n1)"
  fi

  if [ -f "$SCRIPT_DIR/.npmrc" ]; then
    ignore_scripts_value="$(sed -nE 's/^[[:space:]]*ignore-scripts[[:space:]]*=[[:space:]]*([^[:space:]]+).*/\1/p' "$SCRIPT_DIR/.npmrc" | tail -n1)"
  fi

  log_info "Terminal para procesos: $TERMINAL_EMULATOR"

  if [ -n "$node_required" ]; then
    log_info "Node requerido por proyecto: >= $node_required"
  else
    log_warn "No hay .nvmrc ni engines.node en package.json; usa una version LTS reciente"
  fi

  log_info "Node en shell actual: v$node_current"
  if [ -n "$node_required" ] && ! version_gte "$node_current" "$node_required"; then
    log_error "Node actual v$node_current esta por debajo del minimo requerido >= $node_required"
    exit 1
  fi

  log_info "npm en shell actual: v$npm_current"

  if [ -n "$npm_lockfile_version" ]; then
    log_info "package-lock lockfileVersion: $npm_lockfile_version"
  fi

  if [ "$ignore_scripts_value" = "true" ]; then
    log_warn "npm ignore-scripts=true detectado; hooks/scripts pueden no ejecutarse"
  else
    log_info "npm ignore-scripts no esta en true (ok para flujo dev normal)"
  fi

  if [ ! -d "$SCRIPT_DIR/node_modules" ]; then
    log_info "node_modules no existe. Ejecutando npm ci..."
    (cd "$SCRIPT_DIR" && npm ci)
  else
    log_info "node_modules ya existe. Se omite npm ci"
  fi

  log_info "Scripts detectados: backend:dev y frontend:dev"

  log_info "Precheck completado"
}

open_terminal() {
  local title="$1"
  local cmd="$2"
  local wrapped_cmd
  local wrapped_cmd_escaped

  # Run workload in a strict subshell; keep terminal open and report errors.
  wrapped_cmd="cd \"$SCRIPT_DIR\"; ( set -e; $cmd ); status=\$?; if [ \$status -ne 0 ]; then echo; echo \"[ERROR] El proceso termino con codigo \$status\"; fi; echo \"[INFO] La terminal permanece abierta.\"; exec bash"
  printf -v wrapped_cmd_escaped '%q' "$wrapped_cmd"

  if [ "$TERMINAL_EMULATOR" = "gnome-terminal" ]; then
    gnome-terminal --title="$title" -- bash -lc "$wrapped_cmd"
    return
  fi

  if [ "$TERMINAL_EMULATOR" = "konsole" ]; then
    # Nueva ventana para evitar que cerrar la terminal principal cierre front/back.
    konsole --new-window -p tabtitle="$title" -e bash -lc "$wrapped_cmd"
    return
  fi

  if [ "$TERMINAL_EMULATOR" = "xfce4-terminal" ]; then
    xfce4-terminal --title="$title" --command="bash -lc $wrapped_cmd_escaped"
    return
  fi

  if [ "$TERMINAL_EMULATOR" = "xterm" ]; then
    xterm -T "$title" -e bash -lc "$wrapped_cmd" &
    return
  fi

  echo "No se encontro un emulador de terminal compatible (gnome-terminal, konsole, xfce4-terminal o xterm)." >&2
  exit 1
}

FRONTEND_CMD='
echo "[INFO] Iniciando frontend..."
npm run frontend:dev
'

BACKEND_CMD='
echo "[INFO] Iniciando backend..."
DB_HOST=localhost DB_PORT='"$DB_PORT_LOCAL"' REDIS_HOST=localhost REDIS_PORT=6379 npm run backend:dev
'

run_preflight_checks

if [ "$CHECK_ONLY" = "true" ]; then
  echo "[INFO] Modo --check completado. No se abrieron terminales."
  exit 0
fi

ensure_docker_dependencies

STARTED_BACKEND="false"
STARTED_FRONTEND="false"

if start_if_port_free "$BACKEND_PORT" "Backend - Node/Express" "$BACKEND_CMD" "Backend"; then
  STARTED_BACKEND="true"
fi

if start_if_port_free "$FRONTEND_PORT" "Frontend - React/Vite" "$FRONTEND_CMD" "Frontend"; then
  STARTED_FRONTEND="true"
fi

if [ "$STARTED_BACKEND" = "true" ] || [ "$STARTED_FRONTEND" = "true" ]; then
  echo "Procesos dev revisados en: $SCRIPT_DIR"
  echo "La terminal principal ya puede cerrarse sin interrumpir las terminales abiertas."
else
  echo "Backend y frontend ya estaban ejecutandose. No se abrieron terminales nuevas."
fi
