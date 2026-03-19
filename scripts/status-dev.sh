#!/usr/bin/env bash

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

print_status() {
  local name="$1"
  local port="$2"
  local url="$3"

  if lsof -nP -iTCP:"$port" -sTCP:LISTEN >/dev/null 2>&1; then
    echo "$name: running on port $port ($url)"
  else
    echo "$name: stopped"
  fi
}

print_status "Postgres" 5432 "localhost:5432"
print_status "Backend" 4000 "http://localhost:4000"
print_status "Frontend" 3000 "http://localhost:3000"
