#!/usr/bin/env bash
# Coloca o projeto OTMS anterior (test.wtourtravel.com) em standby.
set -euo pipefail

echo "→ Desabilitando site nginx wtt-frontend..."
rm -f /etc/nginx/sites-enabled/wtt-frontend

echo "→ Parando serviços OTMS (arquivos mantidos em /opt/wtt-backend)..."
systemctl stop wtt-backend.service 2>/dev/null || true
systemctl stop wtt-amadeus.service 2>/dev/null || true
systemctl disable wtt-backend.service 2>/dev/null || true
systemctl disable wtt-amadeus.service 2>/dev/null || true

echo "→ Standby concluído. Para reativar: systemctl enable --now wtt-backend && ln -sf /etc/nginx/sites-available/wtt-frontend /etc/nginx/sites-enabled/"
