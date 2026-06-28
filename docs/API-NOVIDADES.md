# Novidades da API — cadastro-sistema

Documentação do que foi implementado pela equipe do app motorista (WTT Driver) e operações em campo.  
**Base URL:** `http://localhost:3005/api` (configurável via `PORT` em `api/.env`)

---

## 1. Visão geral

| Área | Prefixo | Autenticação | Uso |
|------|---------|--------------|-----|
| **API mobile** | `/api/v1` | Token integração + token motorista | App WTT Driver — corridas, checkpoints, checklists |
| **Checklists (web)** | `/api/checklist-templates`, `/api/vehicle-checklists` | JWT admin | Gestão de modelos e consulta de preenchimentos |
| **Evidências fotográficas** | `/api/uploads` | JWT admin ou token motorista | Fotos de embarque/desembarque |
| **Disponibilidade (escala)** | `/api/v1/driver/availability`, `/api/motoristas/disponiveis` | Token motorista / JWT admin | Escala do motorista e filtro na atribuição |
| **Monitoramento ao vivo** | `/api/monitoramento/live-positions`, `/api/v1/driver/location` | JWT admin / token motorista | GPS em tempo real no painel de monitoramento |

Além disso:

- Rotas de **transfers** passaram a preencher `lat`/`lon` automaticamente via geocoding.
- Cadastro de **motoristas** ganhou campos de acesso ao app.

---

## 2. API mobile — `/api/v1`

Arquivo: `api/src/routes/v1/index.js`  
Auth: `api/src/middleware/mobileAuth.js`  
Mappers: `api/src/lib/v1-mappers.js`

### 2.1 Variáveis de ambiente

```env
MOBILE_CLIENT_ID=cadastro_mobile
MOBILE_CLIENT_SECRET=cadastro_mobile_dev_secret
JWT_SECRET=...
```

### 2.2 Autenticação

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `POST` | `/v1/auth/token` | — | `client_id` + `client_secret` → token de integração (25 min) |
| `GET` | `/v1/auth/validate` | Integração | Valida token |
| `GET` | `/v1/auth/password_public_key` | Integração | Retorna `{ skip_encryption: true }` |
| `POST` | `/v1/driver/auth/login` | Integração | `codigo_acesso` + `password` → token motorista (8 h) |

### 2.3 Bookings (transfers)

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `GET` | `/v1/bookings` | Integração ou motorista | Lista reservas do motorista |
| `GET` | `/v1/bookings/:id` | Integração ou motorista | Detalhe com `booking_routes` |

Resposta no formato compatível com contrato Rails (`mapReservaToBooking`).

### 2.4 Checkpoints da corrida

Persistência em `checkpoint_state` (JSONB) na tabela `reservas_operacionais`.

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `GET` | `/v1/driver/bookings/:id/checkpoints` | Motorista | Lista checkpoints |
| `POST` | `/v1/driver/bookings/:id/checkpoints/start` | Motorista | Inicia corrida (`status → in_progress`) |
| `POST` | `/v1/driver/bookings/:id/checkpoints/advance` | Motorista | Avança etapa; aceita `multipart` com `evidence[]` |

**Sequência de etapas** (`description` no JSON):

| Ordem | `description` |
|-------|---------------|
| 1 | `going_to_pickup_place` |
| 2 | `arived_on_boarding_area` |
| 3 | `passenger_in_the_car` |
| 4 | `going_to_dropoff_place` |
| 5 | `arived_on_dropoff_area` |
| 6 | `got_out_of_the_car` |
| 7 | `finish` |

**Body do `advance` (form-data):**

- `finished_lat`, `finished_lon`, `finished_at` (opcional)
- `started_lat`, `started_lon`, `started_at` (opcional, ao abrir próxima etapa)
- `evidence[]` — arquivos JPEG das fotos de evidência

### 2.5 Checklists (motorista)

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `GET` | `/v1/driver/checklists/pending` | Motorista | Pendências calculadas por regras de negócio |
| `GET` | `/v1/checklist_templates` | Integração ou motorista | Modelos ativos |
| `GET` | `/v1/checklist_templates/:id` | Integração ou motorista | Detalhe do modelo |
| `GET` | `/v1/driver/checklist_templates/:id` | Motorista | Idem |
| `GET` | `/v1/vehicle_checklists` | Integração ou motorista | Histórico |
| `GET` | `/v1/driver/vehicle_checklists/:id` | Motorista | Detalhe de um preenchimento |
| `POST` | `/v1/driver/vehicle_checklists` | Motorista | Criar/preencher (`multipart`) |
| `PATCH` | `/v1/driver/vehicle_checklists/:id` | Motorista | Atualizar/concluir |

**Timings de checklist (`timing` no modelo):**

| Valor | Comportamento |
|-------|---------------|
| `journey_start` | Obrigatório no início do dia; bloqueia início de corrida |
| `journey_end` | Encerramento de jornada |
| `before_booking` | Antes de cada corrida |
| `after_booking` | Após corrida finalizada |
| `standalone` | Avulso |

Lógica de pendências: `api/src/lib/checklist-pending.js`

### 2.6 Outros endpoints mobile

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `GET` | `/v1/employees` | Integração ou motorista | Dados do motorista logado |
| `GET` | `/v1/vehicles` | Integração ou motorista | Veículos |
| `GET` | `/v1/settings` | Público | Branding da empresa |
| `POST` | `/v1/driver/location` | Motorista | Atualiza posição GPS ao vivo (monitoramento) |

**Body do `POST /v1/driver/location`:**

```json
{
  "lat": -22.9,
  "lon": -43.2,
  "accuracy": 12,
  "heading": 180,
  "speed": 8.5,
  "reservaId": 123
}
```

O app envia durante corrida ativa (estados entre embarque e desembarque), a cada ~25 s ou 30 m de deslocamento, inclusive em segundo plano quando o motorista concede permissão.

---

## 3. Monitoramento — posição ao vivo

### `GET /api/monitoramento/live-positions`

Retorna a última posição conhecida de cada motorista (atualizada nas últimas 6 h).

Arquivo: `api/src/routes/monitoramento.routes.js`  
Lib: `api/src/lib/driver-location.js`  
Tabela: `motorista_localizacoes` (PK `motorista_id`)

O painel **Monitoramento** faz polling deste endpoint e prioriza GPS ao vivo sobre o último checkpoint quando a posição é mais recente.

Migration: `database/migration_motorista_localizacoes.sql`

---

## 4. Checklists — painel web

### `/api/checklist-templates`

Arquivo: `api/src/routes/checklist-templates.routes.js`

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/checklist-templates` | Lista modelos |
| `GET` | `/checklist-templates/:id` | Detalhe com itens |
| `POST` | `/checklist-templates` | Criar modelo |
| `PUT` | `/checklist-templates/:id` | Atualizar |
| `DELETE` | `/checklist-templates/:id` | Excluir |

**Campos do modelo:**

- `nome`, `codigo` (único), `descricao`
- `categoria` — ex.: `maintenance`, `fleet`, `trip`
- `timing` — ver tabela na seção 2.5
- `obrigatorio` — boolean
- `frequencia_dias` — para checklists periódicos
- `ativo`
- `itens[]` — `rotulo`, `tipo_item` (`ok_nok`, `numeric`, `text`, `date`), `posicao`, `exige_foto_se_falha`

### `/api/vehicle-checklists`

Arquivo: `api/src/routes/vehicle-checklists.routes.js` (somente leitura no web)

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/vehicle-checklists` | Lista preenchimentos (`?employee_id=` ou `?motorista_id=`) |
| `GET` | `/vehicle-checklists/:id` | Detalhe com respostas |

### Tabelas

- `checklist_templates`
- `checklist_template_itens`
- `vehicle_checklists`
- `vehicle_checklist_respostas`

Migration: `database/migration_checklists.sql`  
Seed de desenvolvimento: `node api/seed-checklists.js`

---

## 5. Upload de evidências — `/api/uploads`

Arquivo: `api/src/routes/uploads.routes.js`

| Método | Rota | Auth | Descrição |
|--------|------|------|-----------|
| `GET` | `/uploads/checkpoint-evidence/:reservaId/:checkpointId/:filename` | Admin ou motorista | Retorna imagem JPEG |

Arquivos salvos em: `api/uploads/checkpoint-evidence/{reservaId}/{checkpointId}/`  
Lib de persistência: `api/src/lib/checkpoint-evidence.js`

As fotos são enviadas pelo app no `POST .../checkpoints/advance` (campo `evidence[]`) e referenciadas no `checkpoint_state`.

---

## 6. Geocoding em transfers

**Serviço:** `api/src/services/geocodingService.js`  
**Provedor:** Photon (Komoot) — sem API key

Ao criar ou editar transfer (`POST`/`PUT` `/api/transfers`), rotas sem `lat`/`lon` são preenchidas automaticamente a partir do endereço.

Funções exportadas:

- `geocodificarEndereco(endereco, cidade, estado)`
- `enriquecerCoordsRota(rota)`
- `enriquecerCoordsRotas(rotas)`

---

## 7. Disponibilidade de motoristas (escala)

### Turnos

| Código | Horário |
|--------|---------|
| `t03_15` | 03h às 15h |
| `t06_18` | 06h às 18h |
| `t14_02` | 14h às 02h (noturno) |
| `t17_05` | 17h às 05h (noturno) |

Tabela: `motorista_disponibilidades` — um turno por motorista por dia (`UNIQUE motorista_id + data`).

Migration: `database/migration_motorista_disponibilidades.sql`

### Mobile — `/api/v1`

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/v1/driver/availability/shifts` | Lista turnos disponíveis |
| `GET` | `/v1/driver/availability?from=&to=` | Escala do motorista logado |
| `PUT` | `/v1/driver/availability` | Marca dia: `{ data, turno, observacao? }` |
| `DELETE` | `/v1/driver/availability/:data` | Remove disponibilidade do dia |

### Web — `/api/motoristas`

| Método | Rota | Descrição |
|--------|------|-----------|
| `GET` | `/motoristas/turnos` | Catálogo de turnos |
| `GET` | `/motoristas/disponiveis?data=&hora=&reserva_id=` | Motoristas com status de disponibilidade no horário |
| `GET` | `/motoristas/:id/disponibilidades?from=&to=` | Escala de um motorista |
| `PUT` | `/motoristas/:id/disponibilidades` | Upsert (admin) |
| `DELETE` | `/motoristas/:id/disponibilidades/:data` | Remove dia |

### Atribuição de transfers

`PATCH /api/transfers/:id/atribuicao` valida se o motorista declarou escala para o horário do pickup.

- Retorna `409` com `codigo: MOTORISTA_INDISPONIVEL` se indisponível
- Envie `ignorarDisponibilidade: true` no body para forçar atribuição

Libs: `api/src/lib/driver-shifts.js`, `api/src/lib/driver-availability.js`

---

## 8. Auth do motorista no cadastro web

Rotas `POST`/`PUT` em `/api/motoristas` passaram a aceitar:

| Campo | Tipo | Descrição |
|-------|------|-----------|
| `codigoAcesso` | string | Login do app (ex.: `MOT-TESTE`) |
| `senhaApp` | string | Senha em texto (armazenada como hash) |
| `appAtivo` | boolean | Habilita ou bloqueia acesso ao app |

Colunas no banco: `codigo_acesso`, `senha_hash`, `app_ativo` — ver `database/migration_checklists.sql`.

---

## 9. Modelos de dados (Prisma)

Arquivo: `api/prisma/schema.prisma`

### Novos models

| Model | Tabela | Uso |
|-------|--------|-----|
| `ChecklistTemplate` | `checklist_templates` | Modelos de checklist |
| `ChecklistTemplateItem` | `checklist_template_itens` | Itens do modelo |
| `VehicleChecklist` | `vehicle_checklists` | Preenchimentos |
| `MotoristaDisponibilidade` | `motorista_disponibilidades` | Escala por dia/turno |
| `MotoristaLocalizacao` | `motorista_localizacoes` | Última posição GPS do motorista |

### Campos novos em models existentes

- `ReservaOperacional.checkpointState` — JSONB com checkpoints do app
- `Motorista.codigoAcesso`, `Motorista.senhaHash`, `Motorista.appAtivo` — acesso ao app
- `Motorista.disponibilidades` — relação com escala
- `Motorista.localizacao` — relação 1:1 com posição ao vivo

---

## 10. App mobile — rede em desenvolvimento

Arquivo: `mobile/src/services/api/env.ts`

Em `__DEV__`, `localhost` no `.env` é reescrito automaticamente:

| Cenário | Host usado |
|---------|------------|
| Celular físico (Wi‑Fi) | IP do Mac vindo do Metro |
| Emulador Android | `10.0.2.2` |
| Simulador iOS | `localhost` |
| Android USB + `adb reverse` | `localhost` (`npm run android` configura) |

Recomendação: deixe `API_BASE_URL` comentado no `mobile/.env` e reinicie o Metro após alterar.

Componente de tracking: `mobile/src/features/ride/components/DriverLocationTracker.tsx` (montado em `RootNavigator` quando autenticado).

---

## 11. Autenticação — referência rápida

| Contexto | Como obter token | Header |
|----------|------------------|--------|
| Painel web | `POST /api/auth/login` | `Authorization: Bearer <jwt>` |
| App (bootstrap) | `POST /api/v1/auth/token` com `client_id`/`client_secret` | `Authorization: Bearer <integration>` |
| App (motorista) | `POST /api/v1/driver/auth/login` com `codigo_acesso`/`password` | `Authorization: Bearer <driver>` |
| Uploads / evidências | Qualquer token válido (admin ou motorista) | Idem |

---

## 12. Migration

```bash
psql $DATABASE_URL -f database/migration_checklists.sql
psql $DATABASE_URL -f database/migration_motorista_disponibilidades.sql
psql $DATABASE_URL -f database/migration_motorista_localizacoes.sql
cd api && npx prisma generate
```

---

## 13. Arquivos de implementação

| Arquivo | Responsabilidade |
|---------|------------------|
| `api/src/routes/v1/index.js` | API mobile |
| `api/src/middleware/mobileAuth.js` | Tokens integração e motorista |
| `api/src/routes/checklist-templates.routes.js` | CRUD modelos checklist |
| `api/src/routes/vehicle-checklists.routes.js` | Leitura checklists preenchidos |
| `api/src/routes/uploads.routes.js` | Servir evidências |
| `api/src/lib/checklist-pending.js` | Regras de pendência |
| `api/src/lib/checklist-serializers.js` | Serialização Rails-compat |
| `api/src/lib/checkpoint-evidence.js` | Upload de fotos |
| `api/src/lib/v1-mappers.js` | Mapeamento bookings/employees |
| `api/src/services/geocodingService.js` | Geocoding Photon |
| `api/src/lib/driver-shifts.js` | Definição e matching de turnos |
| `api/src/lib/driver-availability.js` | CRUD escala e validação na atribuição |
| `api/src/lib/driver-location.js` | Upsert e listagem de GPS ao vivo |
| `api/src/routes/monitoramento.routes.js` | Monitoramento web + live-positions |
| `api/seed-checklists.js` | Seed de modelos para dev |

---

## 14. Rotas adicionadas

```
# Mobile /v1
POST   /api/v1/auth/token
GET    /api/v1/auth/validate
GET    /api/v1/auth/password_public_key
GET    /api/v1/settings
POST   /api/v1/driver/auth/login
GET    /api/v1/employees
GET    /api/v1/vehicles
GET    /api/v1/bookings
GET    /api/v1/bookings/:id
GET    /api/v1/driver/bookings/:id/checkpoints
POST   /api/v1/driver/bookings/:id/checkpoints/start
POST   /api/v1/driver/bookings/:id/checkpoints/advance
GET    /api/v1/driver/checklists/pending
GET    /api/v1/checklist_templates
GET    /api/v1/checklist_templates/:id
GET    /api/v1/driver/checklist_templates/:id
GET    /api/v1/vehicle_checklists
GET    /api/v1/driver/vehicle_checklists/:id
POST   /api/v1/driver/vehicle_checklists
PATCH  /api/v1/driver/vehicle_checklists/:id
GET    /api/v1/driver/availability/shifts
GET    /api/v1/driver/availability
PUT    /api/v1/driver/availability
DELETE /api/v1/driver/availability/:data
POST   /api/v1/driver/location

# Monitoramento
GET    /api/monitoramento/live-positions

# Checklists web
GET    /api/checklist-templates
POST   /api/checklist-templates
PUT    /api/checklist-templates/:id
DELETE /api/checklist-templates/:id
GET    /api/vehicle-checklists
GET    /api/vehicle-checklists/:id

# Motoristas — escala
GET    /api/motoristas/turnos
GET    /api/motoristas/disponiveis
GET    /api/motoristas/:id/disponibilidades
PUT    /api/motoristas/:id/disponibilidades
DELETE /api/motoristas/:id/disponibilidades/:data

# Uploads
GET    /api/uploads/checkpoint-evidence/:reservaId/:checkpointId/:filename
```

---

*Atualizado em junho/2026.*
