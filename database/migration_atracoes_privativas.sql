-- =============================================================
-- MIGRATION: Atrações Privativas
-- Adiciona:
--   1. Coluna `tipo` na tabela passeios (compartilhado | privativo)
--   2. Colunas NET estrangeiro (adulto, criança, idoso)
--   3. Tabela de junção passeio_itinerario_itens
--      (vincula passeios privativos a cadastro_itinerarios)
-- Idempotente: usa IF NOT EXISTS / verificações antes de inserir
-- =============================================================

-- 1. Tipo da atração
ALTER TABLE passeios
  ADD COLUMN IF NOT EXISTS tipo VARCHAR(20) NOT NULL DEFAULT 'compartilhado';

-- 2. NET estrangeiro
ALTER TABLE passeios
  ADD COLUMN IF NOT EXISTS valor_adulto_estrangeiro  DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS valor_crianca_estrangeira DECIMAL(10,2),
  ADD COLUMN IF NOT EXISTS valor_idoso_estrangeiro   DECIMAL(10,2);

-- 3. Tabela de junção: passeio (privativo) ↔ cadastro_itinerarios
CREATE TABLE IF NOT EXISTS passeio_itinerario_itens (
    id             SERIAL PRIMARY KEY,
    passeio_id     INT NOT NULL REFERENCES passeios(id) ON DELETE CASCADE,
    itinerario_id  INT NOT NULL REFERENCES cadastro_itinerarios(id) ON DELETE CASCADE,
    ordem          INT NOT NULL DEFAULT 0,
    criado_em      TIMESTAMP NOT NULL DEFAULT NOW(),
    UNIQUE (passeio_id, itinerario_id)
);

CREATE INDEX IF NOT EXISTS idx_passeio_itinerario_itens_passeio
    ON passeio_itinerario_itens(passeio_id);

CREATE INDEX IF NOT EXISTS idx_passeio_itinerario_itens_itinerario
    ON passeio_itinerario_itens(itinerario_id);