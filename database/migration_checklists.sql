-- Auth app motorista
ALTER TABLE motoristas
  ADD COLUMN IF NOT EXISTS codigo_acesso VARCHAR(30) UNIQUE,
  ADD COLUMN IF NOT EXISTS senha_hash TEXT,
  ADD COLUMN IF NOT EXISTS app_ativo BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE reservas_operacionais
  ADD COLUMN IF NOT EXISTS checkpoint_state JSONB;

-- Modelos de checklist
CREATE TABLE IF NOT EXISTS checklist_templates (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(200) NOT NULL,
  codigo VARCHAR(50) NOT NULL UNIQUE,
  descricao TEXT,
  categoria VARCHAR(20) NOT NULL DEFAULT 'maintenance',
  timing VARCHAR(30) NOT NULL DEFAULT 'standalone',
  booking_link VARCHAR(20) NOT NULL DEFAULT 'none',
  obrigatorio BOOLEAN NOT NULL DEFAULT false,
  frequencia_dias INTEGER,
  ativo BOOLEAN NOT NULL DEFAULT true,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS checklist_template_itens (
  id SERIAL PRIMARY KEY,
  template_id INTEGER NOT NULL REFERENCES checklist_templates(id) ON DELETE CASCADE,
  rotulo VARCHAR(500) NOT NULL,
  tipo_item VARCHAR(20) NOT NULL DEFAULT 'ok_nok',
  posicao INTEGER NOT NULL DEFAULT 0,
  exige_foto_se_falha BOOLEAN NOT NULL DEFAULT false,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicle_checklists (
  id SERIAL PRIMARY KEY,
  veiculo_id INTEGER NOT NULL REFERENCES veiculos(id),
  template_id INTEGER NOT NULL REFERENCES checklist_templates(id),
  motorista_id INTEGER NOT NULL REFERENCES motoristas(id),
  reserva_id INTEGER REFERENCES reservas_operacionais(id),
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
  concluido_em TIMESTAMPTZ,
  motorista_lat DECIMAL(10,7),
  motorista_lon DECIMAL(10,7),
  observacoes TEXT,
  template_snapshot JSONB,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicle_checklist_respostas (
  id SERIAL PRIMARY KEY,
  vehicle_checklist_id INTEGER NOT NULL REFERENCES vehicle_checklists(id) ON DELETE CASCADE,
  template_item_id INTEGER NOT NULL REFERENCES checklist_template_itens(id),
  valor_ok BOOLEAN,
  valor_numerico DECIMAL(12,2),
  valor_texto TEXT,
  valor_data DATE,
  fotos_json JSONB,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (vehicle_checklist_id, template_item_id)
);
