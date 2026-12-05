#!/usr/bin/env bash
# Starts Postgres (if Docker is available), applies migrations and the seed,
# then runs the API and web dev servers. Pass --tunnel to add cloudflared.
set -euo pipefail

cd "$(dirname "$0")/.."

tunnel=false
for arg in "$@"; do
  case "$arg" in
    --tunnel) tunnel=true ;;
    *) echo "unknown argument: $arg (only --tunnel is supported)" >&2; exit 1 ;;
  esac
done

if [[ ! -f .env ]]; then
  echo "No .env found. Run: cp .env.example .env" >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "npm is required." >&2
  exit 1
fi

if [[ ! -d node_modules ]]; then
  echo "Installing dependencies..."
  npm install
fi

# Start the database only when Docker Compose is available. If it is not,
# migrations will fail with a clear message rather than being skipped silently.
if command -v docker >/dev/null 2>&1 && docker compose version >/dev/null 2>&1; then
  echo "Starting Postgres..."
  docker compose up -d db
  echo -n "Waiting for Postgres"
  for _ in $(seq 1 30); do
    if docker compose exec -T db pg_isready -U leswa -d leswa >/dev/null 2>&1; then
      echo " ready"
      break
    fi
    echo -n "."
    sleep 1
  done
fi

npm run db:migrate
npm run db:seed

pids=()
cleanup() {
  trap - EXIT INT TERM
  for pid in "${pids[@]:-}"; do
    kill "$pid" 2>/dev/null || true
  done
}
trap cleanup EXIT INT TERM

npm run dev:api &
pids+=("$!")

npm run dev:web &
pids+=("$!")

if $tunnel; then
  if command -v cloudflared >/dev/null 2>&1; then
    echo "Starting cloudflared tunnel to http://127.0.0.1:5173"
    echo "Copy the printed hostname into TUNNEL_HOST in .env, then restart Vite."
    cloudflared tunnel --url http://127.0.0.1:5173 &
    pids+=("$!")
  else
    echo "cloudflared is not installed; skipping the tunnel." >&2
  fi
fi

echo "API: http://127.0.0.1:8787/health"
echo "Web: http://127.0.0.1:5173"

# Exit when the first process exits, then clean up the rest.
wait -n
