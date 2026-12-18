#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")/.."
if [[ -f .env ]]; then set -a; source .env; set +a; fi
source .venv/bin/activate
export PLAYWRIGHT_BROWSERS_PATH="$PWD/storage/browsers"
export STUDIO_PORT="${STUDIO_PORT:-8118}"
start_api(){ uvicorn backend.main:app --host "${STUDIO_HOST:-127.0.0.1}" --port "$STUDIO_PORT"; }
case "${1:-all}" in
api) start_api ;;
worker) exec python -m backend.worker ;;
all)
python -c 'from backend.db import initialize;initialize()'
uvicorn backend.main:app --host "${STUDIO_HOST:-127.0.0.1}" --port "$STUDIO_PORT" &
api_pid=$!
python -m backend.worker &
worker_pid=$!
trap 'kill -TERM "$api_pid" "$worker_pid" 2>/dev/null || true; wait || true' EXIT
trap 'exit 0' TERM INT
wait -n
;;
*) exit 2 ;;
esac
