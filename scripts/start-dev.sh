#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCAL_NODE_BIN="$ROOT_DIR/.local/node/bin"
RUN_DIR="$ROOT_DIR/.local/run"
LOG_DIR="$ROOT_DIR/.local/logs"
POSTGRES_DATA_DIR="$ROOT_DIR/.local/postgres/data"
POSTGRES_LOG_FILE="$ROOT_DIR/.local/postgres/postgres.log"
POSTGRES_PID_FILE="$RUN_DIR/postgres.pid"
BACKEND_PID_FILE="$RUN_DIR/backend.pid"
FRONTEND_PID_FILE="$RUN_DIR/frontend.pid"

mkdir -p "$RUN_DIR" "$LOG_DIR"

export PATH="$LOCAL_NODE_BIN:$PATH"

find_postgres_bin_dir() {
  local candidates=(
    "/Volumes/Postgres-2.8.5-17/Postgres.app/Contents/Versions/17/bin"
    "/Applications/Postgres.app/Contents/Versions/17/bin"
    "/Applications/Postgres.app/Contents/Latest/bin"
  )

  local dir
  for dir in "${candidates[@]}"; do
    if [[ -x "$dir/postgres" ]]; then
      printf '%s\n' "$dir"
      return 0
    fi
  done

  return 1
}

is_pid_running() {
  local pid_file="$1"

  if [[ ! -f "$pid_file" ]]; then
    return 1
  fi

  local pid
  pid="$(tr -d '[:space:]' < "$pid_file")"

  if [[ -z "$pid" ]]; then
    return 1
  fi

  if kill -0 "$pid" 2>/dev/null; then
    return 0
  fi

  rm -f "$pid_file"
  return 1
}

start_postgres() {
  if lsof -nP -iTCP:5432 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Postgres is already listening on port 5432."
    return 0
  fi

  if [[ ! -d "$POSTGRES_DATA_DIR" ]]; then
    echo "Postgres data directory not found at $POSTGRES_DATA_DIR"
    exit 1
  fi

  local postgres_bin_dir
  if ! postgres_bin_dir="$(find_postgres_bin_dir)"; then
    echo "Could not find a Postgres.app binary."
    echo "Mount Postgres.app again or install it in /Applications/Postgres.app."
    exit 1
  fi

  echo "Starting Postgres..."
  nohup "$postgres_bin_dir/postgres" -D "$POSTGRES_DATA_DIR" -p 5432 >>"$POSTGRES_LOG_FILE" 2>&1 &
  echo $! > "$POSTGRES_PID_FILE"

  local attempts=0
  until lsof -nP -iTCP:5432 -sTCP:LISTEN >/dev/null 2>&1; do
    attempts=$((attempts + 1))
    if (( attempts > 20 )); then
      echo "Postgres did not start successfully. Check $POSTGRES_LOG_FILE"
      exit 1
    fi
    sleep 1
  done

  echo "Postgres started on port 5432."
}

start_backend() {
  if lsof -nP -iTCP:4000 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Backend is already listening on port 4000."
    return 0
  fi

  echo "Starting backend..."
  (
    cd "$ROOT_DIR/backend"
    nohup npm run start:dev >>"$LOG_DIR/backend.log" 2>&1 &
    echo $! > "$BACKEND_PID_FILE"
  )

  local attempts=0
  until curl -sf "http://127.0.0.1:4000/docs" >/dev/null 2>&1; do
    attempts=$((attempts + 1))
    if (( attempts > 30 )); then
      echo "Backend did not become ready. Check $LOG_DIR/backend.log"
      exit 1
    fi
    sleep 1
  done

  echo "Backend started on http://localhost:4000"
}

start_frontend() {
  if lsof -nP -iTCP:3000 -sTCP:LISTEN >/dev/null 2>&1; then
    echo "Frontend is already listening on port 3000."
    return 0
  fi

  echo "Starting frontend..."
  (
    cd "$ROOT_DIR/frontend"
    nohup npm run dev >>"$LOG_DIR/frontend.log" 2>&1 &
    echo $! > "$FRONTEND_PID_FILE"
  )

  local attempts=0
  until curl -sf "http://127.0.0.1:3000" >/dev/null 2>&1; do
    attempts=$((attempts + 1))
    if (( attempts > 30 )); then
      echo "Frontend did not become ready. Check $LOG_DIR/frontend.log"
      exit 1
    fi
    sleep 1
  done

  echo "Frontend started on http://localhost:3000"
}

start_postgres
start_backend
start_frontend

echo
echo "BizDoctor AI dev stack is ready:"
echo "- Frontend: http://localhost:3000"
echo "- Backend: http://localhost:4000"
echo "- Swagger: http://localhost:4000/docs"
