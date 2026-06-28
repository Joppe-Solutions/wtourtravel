-- Disponibilidade de motoristas (escala por dia + turno)
CREATE TABLE IF NOT EXISTS motorista_disponibilidades (
  id SERIAL PRIMARY KEY,
  motorista_id INTEGER NOT NULL REFERENCES motoristas(id) ON DELETE CASCADE,
  data DATE NOT NULL,
  turno VARCHAR(10) NOT NULL CHECK (turno IN ('t03_15', 't06_18', 't14_02', 't17_05')),
  observacao TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (motorista_id, data)
);

CREATE INDEX IF NOT EXISTS idx_motorista_disponibilidades_data
  ON motorista_disponibilidades (data);

CREATE INDEX IF NOT EXISTS idx_motorista_disponibilidades_motorista_data
  ON motorista_disponibilidades (motorista_id, data);
