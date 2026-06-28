#!/usr/bin/env bash
# Executar na VPS como root após rsync do projeto.
set -euo pipefail

APP_ROOT="/opt/cadastro-sistema"
WEB_ROOT="/var/www/cadastro-frontend"
DB_NAME="cadastro_sistema"
DB_USER="cadastro"
ENV_FILE="$APP_ROOT/api/.env"

echo "=== Cadastro Sistema — setup VPS ==="

if [[ ! -f "$APP_ROOT/api/package.json" ]]; then
  echo "ERRO: $APP_ROOT/api não encontrado. Rode o rsync antes."
  exit 1
fi

# ── PostgreSQL ──
if ! sudo -u postgres psql -tAc "SELECT 1 FROM pg_roles WHERE rolname='$DB_USER'" | grep -q 1; then
  DB_PASS="$(openssl rand -base64 24 | tr -d '/+=' | head -c 32)"
  sudo -u postgres psql -v ON_ERROR_STOP=1 <<SQL
CREATE USER $DB_USER WITH PASSWORD '$DB_PASS';
CREATE DATABASE $DB_NAME OWNER $DB_USER;
GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;
SQL
  echo "DB_PASS=$DB_PASS" > /root/cadastro-db-credentials.txt
  chmod 600 /root/cadastro-db-credentials.txt
  echo "→ Credenciais DB salvas em /root/cadastro-db-credentials.txt"
else
  DB_PASS="$(grep '^DB_PASS=' /root/cadastro-db-credentials.txt 2>/dev/null | cut -d= -f2- || true)"
  if [[ -z "$DB_PASS" ]]; then
    echo "ERRO: usuário $DB_USER existe mas /root/cadastro-db-credentials.txt não encontrado."
    exit 1
  fi
fi

echo "→ Aplicando migrations SQL..."
export PGPASSWORD="$DB_PASS"
DB_URL="postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME"

MIGRATIONS=(
  init.sql
  migration_reservas_operacionais.sql
  migration_reserva_rotas_horario_voo.sql
  migration_reservas_precificacao.sql
  migration_reservas_passeio_vinculo.sql
  migration_reservas_fase2_passeios.sql
  migration_passeio_privativo_v2.sql
  migration_tarifas_transfer.sql
  migration_transfer_motivo_noshow.sql
  migration_parceiros.sql
  migration_extras.sql
  migration_extras_dedupe.sql
  migration_veiculos.sql
  migration_veiculos_financiamento_parcelas.sql
  migration_tipos_manutencao.sql
  migration_motoristas.sql
  migration_funcionarios.sql
  migration_fornecedores_dados_bancarios.sql
  migration_guias_dados_bancarios.sql
  migration_guias_telefone2.sql
  migration_passeios_duracao.sql
  migration_atracoes_privativas.sql
  migration_restaurantes_ativo.sql
  migration_configuracao_empresa.sql
  migration_monitoramento_v2.sql
  migration_cadastro_itinerario.sql
  migration_cadastro_itinerario_guia.sql
  migration_cadastro_itinerarios_status.sql
  migration_cadastro_itinerarios_valores.sql
  migration_passeios_personalizados.sql
  migration_passeios_personalizados_valor_adicional.sql
  migration_categoria_veiculo_dados_legado.sql
  migration_categoria_veiculo_valores_horario.sql
  migration_custos_veiculos.sql
  migration_checklists.sql
  migration_motorista_disponibilidades.sql
  migration_motorista_localizacoes.sql
)

for f in "${MIGRATIONS[@]}"; do
  path="$APP_ROOT/database/$f"
  if [[ -f "$path" ]]; then
    echo "  · $f"
    psql "$DB_URL" -v ON_ERROR_STOP=0 -f "$path" >/dev/null 2>&1 || psql "$DB_URL" -f "$path" || true
  fi
done
unset PGPASSWORD

# ── API .env ──
JWT_SECRET="$(openssl rand -hex 32)"
if [[ ! -f "$ENV_FILE" ]]; then
  cat > "$ENV_FILE" <<EOF
DATABASE_URL="postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME"
PORT=3005
JWT_SECRET="$JWT_SECRET"
MOBILE_CLIENT_ID=cadastro_mobile
MOBILE_CLIENT_SECRET=cadastro_mobile_prod_secret
NODE_ENV=production
EOF
  chmod 640 "$ENV_FILE"
  chown www-data:www-data "$ENV_FILE"
  echo "→ .env criado em $ENV_FILE"
else
  echo "→ .env já existe, mantendo."
fi

# ── npm + prisma ──
cd "$APP_ROOT/api"
npm ci --omit=dev
npx prisma generate
chown -R www-data:www-data "$APP_ROOT/api"

# ── uploads dir ──
mkdir -p "$APP_ROOT/api/uploads/checkpoint-evidence"
chown -R www-data:www-data "$APP_ROOT/api/uploads"

# ── seed checklists ──
sudo -u www-data bash -c "cd $APP_ROOT/api && node seed-checklists.js" 2>/dev/null || true

# ── admin inicial ──
sudo -u www-data bash -c "cd $APP_ROOT/api && node $APP_ROOT/deploy/seed-admin.js" 2>/dev/null || \
  sudo -u www-data bash -c "cd $APP_ROOT/api && node ../deploy/seed-admin.js"

# ── systemd ──
cp "$APP_ROOT/deploy/systemd/cadastro-api.service" /etc/systemd/system/
systemctl daemon-reload
systemctl enable cadastro-api.service
systemctl restart cadastro-api.service

# ── frontend static ──
mkdir -p "$WEB_ROOT"
if [[ -d "$APP_ROOT/frontend-dist" ]]; then
  rsync -a --delete "$APP_ROOT/frontend-dist/" "$WEB_ROOT/"
else
  echo "AVISO: frontend-dist não encontrado — suba o build antes."
fi
chown -R www-data:www-data "$WEB_ROOT"

# ── nginx + SSL ──
mkdir -p /etc/ssl/cadastro-frontend
cp "$APP_ROOT/deploy/nginx/cadastro-frontend-http-only.conf" /etc/nginx/sites-available/cadastro-frontend
ln -sf /etc/nginx/sites-available/cadastro-frontend /etc/nginx/sites-enabled/cadastro-frontend

bash "$APP_ROOT/deploy/standby-wtt.sh"
nginx -t && systemctl reload nginx

if [[ ! -f /etc/ssl/cadastro-frontend/fullchain.pem ]]; then
  echo "→ Emitindo certificado SSL..."
  /root/.acme.sh/acme.sh --issue -d teste.wtourtravel.com -w "$WEB_ROOT" --force || true
  /root/.acme.sh/acme.sh --install-cert -d teste.wtourtravel.com \
    --key-file /etc/ssl/cadastro-frontend/privkey.pem \
    --fullchain-file /etc/ssl/cadastro-frontend/fullchain.pem \
    --reloadcmd "systemctl reload nginx" || true
fi

cp "$APP_ROOT/deploy/nginx/cadastro-frontend.conf" /etc/nginx/sites-available/cadastro-frontend
nginx -t && systemctl reload nginx

echo ""
echo "=== Deploy concluído ==="
echo "Web:  https://teste.wtourtravel.com"
echo "API:  https://teste.wtourtravel.com/api"
echo "Credenciais admin: /root/cadastro-admin-credentials.txt"
systemctl --no-pager status cadastro-api.service | head -5
