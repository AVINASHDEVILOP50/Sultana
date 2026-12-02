#!/usr/bin/env bash
set -Eeuo pipefail

# Starts Sultana + Lavalink as companion processes in the existing Minecraft
# Pterodactyl container. Minecraft itself remains the panel's foreground process.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOG_DIR="$ROOT/logs/pterodactyl"
PID_DIR="$ROOT/.runtime/pids"
mkdir -p "$LOG_DIR" "$PID_DIR"

fail() {
  echo "[Sultana launcher] ERROR: $*" >&2
  exit 1
}

# Prefer the portable runtime uploaded under Sultana/.runtime/node.
if [[ -x "$ROOT/.runtime/node/bin/node" ]]; then
  NODE="$ROOT/.runtime/node/bin/node"
  NPM="$ROOT/.runtime/node/bin/npm"
elif command -v node >/dev/null 2>&1; then
  NODE="$(command -v node)"
  NPM="$(command -v npm || true)"
else
  fail "Node.js 20.10+ not found. Install/use Sultana/.runtime/node/bin/node."
fi

"$NODE" -e 'const v=process.versions.node.split(".").map(Number); if (v[0] < 20 || (v[0] === 20 && v[1] < 10)) process.exit(1)' \
  || fail "Node.js 20.10+ is required."

command -v java >/dev/null 2>&1 || fail "Java 17+ is required."
java -version 2>&1 | head -n 1
[[ -f "$ROOT/lavalink/Lavalink.jar" ]] || fail "Missing $ROOT/lavalink/Lavalink.jar."
[[ -f "$ROOT/package.json" ]] || fail "package.json not found; upload repository contents directly into /home/container/Sultana."
[[ -d "$ROOT/node_modules" ]] || fail "node_modules missing. Run npm ci --omit=dev in Sultana first."
[[ -n "${LAVALINK_PASSWORD:-}" ]] || fail "Set LAVALINK_PASSWORD in Pterodactyl Startup variables."

start_if_not_running() {
  local name="$1" pidfile="$2" logfile="$3"
  shift 3
  if [[ -f "$pidfile" ]]; then
    local old_pid
    old_pid="$(cat "$pidfile" 2>/dev/null || true)"
    if [[ -n "$old_pid" ]] && kill -0 "$old_pid" 2>/dev/null; then
      echo "[Sultana launcher] $name already running (PID $old_pid)."
      return
    fi
    rm -f "$pidfile"
  fi

  nohup "$@" >>"$logfile" 2>&1 </dev/null &
  local pid=$!
  echo "$pid" > "$pidfile"
  echo "[Sultana launcher] Started $name (PID $pid). Log: $logfile"
}

cd "$ROOT"
start_if_not_running "Lavalink" "$PID_DIR/lavalink.pid" "$LOG_DIR/lavalink.log" \
  java -Xms128M -Xmx512M -jar "$ROOT/lavalink/Lavalink.jar" \
  --spring.config.location="file:$ROOT/lavalink/application.yml"

start_if_not_running "Sultana bot" "$PID_DIR/bot.pid" "$LOG_DIR/bot.log" \
  "$NODE" "$ROOT/src/app.js"

echo "[Sultana launcher] Companion launch commands issued."
