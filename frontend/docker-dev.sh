#!/bin/sh
# Keep the persistent dependency volume consistent with the bind-mounted sources.
set -eu
cd "$(dirname "$0")"

marker=node_modules/.digi-rh-dependencies
vite_pid=""

stop_vite() {
  if [ -n "$vite_pid" ]; then
    kill "$vite_pid" 2>/dev/null || true
    wait "$vite_pid" 2>/dev/null || true
    vite_pid=""
  fi
}
trap 'stop_vite; exit 0' TERM INT HUP

manifest_hash() {
  sha256sum package.json package-lock.json | sha256sum | cut -d ' ' -f 1
}

dependencies_valid() {
  [ -f node_modules/vite/bin/vite.js ] &&
  [ -f node_modules/pdfjs-dist/build/pdf.worker.min.mjs ] &&
  [ -d node_modules/pdfjs-dist/standard_fonts ] &&
  node -e 'for (const name of ["vite", "react", "jspdf", "jspdf-autotable", "pdfjs-dist"]) require.resolve(name)'
}

ensure_dependencies() {
  if [ -f "$marker" ] && [ "$(cat "$marker")" = "$1" ] && dependencies_valid; then
    return
  fi
  echo "[Digi RH] Synchronisation des dépendances frontend (npm ci)..."
  npm ci --no-audit --no-fund
  if ! dependencies_valid; then
    echo "[Digi RH] Installation incomplète : vérifiez les journaux npm, notamment pdfjs-dist." >&2
    exit 1
  fi
  printf '%s\n' "$1" > "$marker"
}

while true; do
  fingerprint="$(manifest_hash)"
  ensure_dependencies "$fingerprint"
  # A git pull may have changed the lockfile during installation.
  if [ "$(manifest_hash)" != "$fingerprint" ]; then
    continue
  fi

  echo "[Digi RH] Démarrage de Vite."
  node node_modules/vite/bin/vite.js --host 0.0.0.0 --port 5173 --strictPort &
  vite_pid=$!

  # A git pull updates the bind-mounted lockfile but does not recreate the
  # Compose service. Restart Vite around a new npm ci if dependencies change.
  while kill -0 "$vite_pid" 2>/dev/null; do
    sleep 3
    if [ "$(manifest_hash)" != "$fingerprint" ]; then
      echo "[Digi RH] Dépendances modifiées : redémarrage automatique."
      stop_vite
      break
    fi
  done

  if [ -n "$vite_pid" ]; then
    # Vite stopped without a lockfile change; let Compose handle restarts.
    status=0
    wait "$vite_pid" || status=$?
    exit "$status"
  fi
done
