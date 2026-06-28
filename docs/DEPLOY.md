# Deploy em produção — cadastro-sistema

## URLs

| Ambiente | URL |
|----------|-----|
| Painel web | https://teste.wtourtravel.com (após DNS) ou https://srv1764603.hstgr.cloud |
| API | `https://<domínio>/api` |
| API mobile | `https://<domínio>/api/v1` |

## DNS obrigatório

O subdomínio **teste.wtourtravel.com** deve apontar para o IP da VPS:

```
teste.wtourtravel.com  A  187.77.60.93
```

> O IP `138.117.217.29` **não** chega ao nginx desta VPS. Enquanto o DNS estiver errado, use `https://srv1764603.hstgr.cloud`.

Após corrigir o DNS, emita o certificado:

```bash
ssh root@srv1764603.hstgr.cloud
bash /opt/cadastro-sistema/deploy/issue-teste-ssl.sh
```

## Deploy / atualização

Na máquina local:

```bash
VPS_PASS='sua-senha' bash deploy/rsync-to-vps.sh
```

## Serviços na VPS

| Serviço | Comando |
|---------|---------|
| API | `systemctl status cadastro-api` |
| Nginx | `systemctl reload nginx` |
| Logs API | `journalctl -u cadastro-api -f` |

Arquivos: `/opt/cadastro-sistema/api`, `/var/www/cadastro-frontend`

## Projeto anterior (standby)

O OTMS em `/opt/wtt-backend` foi parado e o site `test.wtourtravel.com` desabilitado no nginx. Para reativar:

```bash
systemctl enable --now wtt-backend wtt-amadeus
ln -sf /etc/nginx/sites-available/wtt-frontend /etc/nginx/sites-enabled/
systemctl reload nginx
```

## Credenciais

- Admin web: `/root/cadastro-admin-credentials.txt` na VPS — após seed: `admin` / `123`
- Banco: `/root/cadastro-db-credentials.txt`
- Mobile (app motorista): `MOT-TESTE` / `teste123`
- Mobile (integração): `CLIENT_ID=cadastro_mobile`, `CLIENT_SECRET=cadastro_mobile_prod_secret`

## App mobile

Em builds de release (`__DEV__=false`), o app usa:

```
https://teste.wtourtravel.com/api
```

Recompile o app após alterar `env.ts`. Em dev local, continue usando Metro sem `API_BASE_URL` fixo.
