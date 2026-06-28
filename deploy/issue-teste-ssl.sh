#!/usr/bin/env bash
# Rode na VPS após teste.wtourtravel.com apontar para 187.77.60.93
set -euo pipefail
WEB_ROOT=/var/www/cadastro-frontend

/root/.acme.sh/acme.sh --issue -d teste.wtourtravel.com -w "$WEB_ROOT" --force
/root/.acme.sh/acme.sh --install-cert -d teste.wtourtravel.com \
  --key-file /etc/ssl/cadastro-frontend/privkey.pem \
  --fullchain-file /etc/ssl/cadastro-frontend/fullchain.pem \
  --reloadcmd "systemctl reload nginx"

echo "SSL para teste.wtourtravel.com instalado."
