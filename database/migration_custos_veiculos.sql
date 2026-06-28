-- Migration: custos_veiculos
-- Registra custos operacionais (combustível, pedágio, manutenção, etc.)
-- associados a um veículo e opcionalmente a um passeio privativo ou compartilhado.

CREATE TABLE custos_veiculos (
  id                   SERIAL PRIMARY KEY,
  veiculo_id           INTEGER NOT NULL REFERENCES veiculos(id),

  -- Vínculo opcional com passeio existente
  -- 'privativo' = Itinerario, 'compartilhado' = PasseioCompartilhado
  passeio_vinculo_tipo VARCHAR(20),
  passeio_vinculo_id   INTEGER,

  -- Descrição livre quando o passeio não está cadastrado no sistema
  passeio_custom       VARCHAR(255),

  -- combustivel | pedagio | estacionamento | manutencao | motorista | seguro | lavagem | outros
  categoria            VARCHAR(30)    NOT NULL,

  valor                NUMERIC(10, 2) NOT NULL,
  data                 DATE           NOT NULL,
  descricao            TEXT,

  criado_em            TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_custos_veiculos_veiculo ON custos_veiculos(veiculo_id);
CREATE INDEX idx_custos_veiculos_data    ON custos_veiculos(data);
