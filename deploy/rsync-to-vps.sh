#!/usr/bin/env bash
# Sincroniza o projeto para a VPS (rodar na máquina local).
set -euo pipefail

VPS_HOST="${VPS_HOST:-root@srv1764603.hstgr.cloud}"
VPS_PASS="${VPS_PASS:-}"
REMOTE_ROOT="/opt/cadastro-sistema"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

SSH_OPTS=(-o StrictHostKeyChecking=no)

echo "→ Build frontend..."
cd "$ROOT/frontend"
VITE_API_URL=/api npm run build
mkdir -p "$ROOT/frontend-dist"
rsync -a --delete dist/ "$ROOT/frontend-dist/"

echo "→ Rsync para VPS..."
RSYNC_ARGS=(-avz --delete
  --exclude node_modules
  --exclude .git
  --exclude mobile/node_modules
  --exclude mobile/ios/Pods
  --exclude mobile/android/.gradle
  --exclude mobile/android/app/build
  --exclude api/node_modules
  --exclude frontend/node_modules
  --exclude frontend/dist
  --exclude api/uploads
  --exclude api/.env
  "$ROOT/api"
  "$ROOT/database"
  "$ROOT/deploy"
  "$ROOT/frontend-dist"
  "$VPS_HOST:$REMOTE_ROOT/")

if [[ -n "$VPS_PASS" ]]; then
  export SSHPASS="$VPS_PASS"
  rsync -e "sshpass -e ssh ${SSH_OPTS[*]}" "${RSYNC_ARGS[@]}"
else
  rsync -e "ssh ${SSH_OPTS[*]}" "${RSYNC_ARGS[@]}"
fi

echo "→ Setup remoto..."
if [[ -n "$VPS_PASS" ]]; then
  if ! command -v sshpass >/dev/null; then
    echo "Instale sshpass ou configure chave SSH."
    exit 1
  fi
  export SSHPASS="$VPS_PASS"
  sshpass -e ssh "${SSH_OPTS[@]}" "$VPS_HOST" "chmod +x $REMOTE_ROOT/deploy/*.sh && bash $REMOTE_ROOT/deploy/server-setup.sh"
else
  ssh "${SSH_OPTS[@]}" "$VPS_HOST" "chmod +x $REMOTE_ROOT/deploy/*.sh && bash $REMOTE_ROOT/deploy/server-setup.sh"
fi

echo "Deploy finalizado."
