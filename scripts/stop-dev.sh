#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RUN_DIR="$ROOT_DIR/.local/run"

stop_by_pid_file() {
  local name="$1"
  local pid_file="$2"

  if [[ ! -f "$pid_file" ]]; then
    echo "$name is not tracked."
    return 0
  fi

  local pid
  pid="$(tr -d '[:space:]' < "$pid_file")"

  if [[ -n "$pid" ]] && kill -0 "$pid" 2>/dev/null; then
    kill "$pid" 2>/dev/null || true
    echo "Stopped $name (PID $pid)."
  else
    echo "$name was not running."
  fi

  rm -f "$pid_file"
}

stop_by_pid_file "frontend" "$RUN_DIR/frontend.pid"
stop_by_pid_file "backend" "$RUN_DIR/backend.pid"
stop_by_pid_file "postgres" "$RUN_DIR/postgres.pid"
