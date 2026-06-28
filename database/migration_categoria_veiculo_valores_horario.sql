-- Migration: Tabela de valores por hora da categoria de veículo
-- Espelha o padrão já existente em guia_valores_horario.
-- Execute no container postgres e depois rode: npx prisma generate

CREATE TABLE IF NOT EXISTS categoria_veiculo_valores_horario (
  id             SERIAL PRIMARY KEY,
  categoria_id   INT            NOT NULL REFERENCES categorias_veiculo(id) ON DELETE CASCADE,
  horas          DECIMAL(5, 1)  NOT NULL,
  valor          DECIMAL(10, 2) NOT NULL,
  criado_em      TIMESTAMPTZ    NOT NULL DEFAULT NOW()
);

-- Índice para acelerar buscas por categoria
CREATE INDEX IF NOT EXISTS idx_cat_veiculo_valores_categoria
  ON categoria_veiculo_valores_horario(categoria_id);